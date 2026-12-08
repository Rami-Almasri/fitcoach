<?php

namespace App\Services\Progress;

use App\Models\HabitLog;
use App\Models\Player;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Streaks for the player dashboard. Workout streaks read `workout_logs` only when that module is installed.
 * A streak is "current" if it includes the current period or the previous one (today not yet done ≠ broken).
 */
class StreakService
{
    public function __construct(private CheckInService $checkIns)
    {
    }

    public function forPlayer(Player $player, ?User $user = null): array
    {
        return [
            'workout' => $this->workout($player),
            'habit' => $this->habit($player),
            'check_in' => $this->checkIn($player),
            'login' => $user ? $this->login($user) : ['current' => 0, 'best' => 0, 'unit' => 'days', 'available' => false],
        ];
    }

    /** Consecutive weeks (and days) with ≥1 completed workout. */
    public function workout(Player $player): array
    {
        if (! Schema::hasTable('workout_logs') || ! Schema::hasColumn('workout_logs', 'completed_at')) {
            return ['current' => 0, 'best' => 0, 'unit' => 'weeks', 'days' => ['current' => 0, 'best' => 0], 'available' => false];
        }
        $tz = GymClock::tz();
        $dates = DB::table('workout_logs')->where('player_id', $player->id)->whereNotNull('completed_at')
            ->when(Schema::hasColumn('workout_logs', 'status'), fn ($q) => $q->where('status', 'completed'))
            ->where('completed_at', '>=', now()->subDays(730))
            ->pluck('completed_at')
            ->map(fn ($d) => CarbonImmutable::parse($d, 'UTC')->setTimezone($tz)->toDateString())
            ->unique()->values()->all();
        $today = GymClock::today();
        $weekStart = (int) settings('localization.first_day_of_week', 1);
        $weeks = collect($dates)->map(fn ($d) => CarbonImmutable::parse($d, $tz)->startOfWeek($weekStart)->toDateString())->unique()->values()->all();

        return self::fromPeriods($weeks, $today->startOfWeek($weekStart), 'week')
            + ['unit' => 'weeks', 'days' => self::fromPeriods($dates, $today, 'day'), 'available' => true];
    }

    /** Consecutive days with at least one completed habit. */
    public function habit(Player $player): array
    {
        $tz = GymClock::tz();
        $dates = HabitLog::where('player_id', $player->id)->where('completed', true)
            ->whereDate('log_date', '>=', GymClock::today()->subDays(730)->toDateString())
            ->distinct()->pluck('log_date')->map(fn ($d) => $d->toDateString())->unique()->values()->all();

        return self::fromPeriods($dates, GymClock::today(), 'day') + ['unit' => 'days', 'available' => true];
    }

    public function checkIn(Player $player): array
    {
        return $this->checkIns->streak($player) + ['unit' => 'check_ins', 'available' => true];
    }

    /** Consecutive active days (user_daily_activity, written by RecordDailyActivity). */
    public function login(User $user): array
    {
        $dates = DB::table('user_daily_activity')->where('user_id', $user->id)
            ->where('date', '>=', now()->subDays(730)->toDateString())
            ->pluck('date')->map(fn ($d) => substr((string) $d, 0, 10))->all();
        $tz = $user->timezone ?: GymClock::tz();

        return self::fromPeriods($dates, CarbonImmutable::now($tz)->startOfDay(), 'day') + ['unit' => 'days', 'available' => true];
    }

    /**
     * @param  array<int,string>  $periods  Y-m-d keys (days, or week starts)
     * @return array{current:int, best:int}
     */
    public static function fromPeriods(array $periods, CarbonImmutable $currentPeriod, string $unit = 'day'): array
    {
        $set = array_flip($periods);
        $step = fn (CarbonImmutable $d, int $n) => $unit === 'week' ? $d->addWeeks($n) : $d->addDays($n);

        $cursor = isset($set[$currentPeriod->toDateString()]) ? $currentPeriod : $step($currentPeriod, -1);
        $current = 0;
        while (isset($set[$cursor->toDateString()]) && $current < 5000) {
            $current++;
            $cursor = $step($cursor, -1);
        }

        $sorted = $periods;
        sort($sorted);
        $best = 0;
        $run = 0;
        $prev = null;
        foreach ($sorted as $p) {
            $d = CarbonImmutable::parse($p, $currentPeriod->getTimezone());
            $run = $prev && $step($prev, 1)->toDateString() === $d->toDateString() ? $run + 1 : 1;
            $best = max($best, $run);
            $prev = $d;
        }

        return ['current' => $current, 'best' => max($best, $current)];
    }
}
