<?php

namespace App\Services\Gamification;

use Carbon\CarbonInterface;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Typed metric resolvers used by badges, challenges and leaderboards. Badge/challenge rules are DATA
 * (criteria JSON); only these generic metrics live in code. Every metric guards the tables of other
 * modules with Schema::hasTable so gamification keeps working when a module is absent (value 0).
 */
class MetricResolver
{
    public const METRICS = ['workouts_completed', 'prs_total', 'streak_days', 'checkins_submitted', 'habit_logs', 'points_total', 'challenge_wins'];

    private static array $schema = [];

    /** Source definition per metric: [table, date column, extra constraint]. */
    private function source(string $metric): ?array
    {
        return match ($metric) {
            'workouts_completed' => $this->has('workout_logs') ? ['workout_logs', $this->col('workout_logs', 'completed_at') ? 'completed_at' : 'created_at',
                fn (Builder $q) => $this->col('workout_logs', 'status') ? $q->where('status', 'completed') : $q->whereNotNull('completed_at')] : null,
            'prs_total' => $this->has('personal_records') ? ['personal_records', $this->col('personal_records', 'achieved_at') ? 'achieved_at' : 'created_at', null] : null,
            'checkins_submitted' => $this->has('check_ins') ? ['check_ins', $this->col('check_ins', 'submitted_at') ? 'submitted_at' : 'created_at',
                fn (Builder $q) => $this->col('check_ins', 'submitted_at') ? $q->whereNotNull('submitted_at') : $q] : null,
            'habit_logs' => $this->has('habit_logs') ? ['habit_logs', $this->col('habit_logs', 'log_date') ? 'log_date' : 'created_at',
                fn (Builder $q) => $this->col('habit_logs', 'completed') ? $q->where('completed', true) : $q] : null,
            'challenge_wins' => ['challenge_participants', 'completed_at', fn (Builder $q) => $q->whereNotNull('completed_at')],
            default => null,
        };
    }

    public function resolve(int $playerId, string $metric, ?CarbonInterface $from = null, ?CarbonInterface $to = null): float
    {
        return (float) ($this->forPlayers([$playerId], $metric, $from, $to)[$playerId] ?? 0);
    }

    /** @return array<int, float> player_id => value (players without data are omitted) */
    public function forPlayers(array $playerIds, string $metric, ?CarbonInterface $from = null, ?CarbonInterface $to = null): array
    {
        $playerIds = array_values(array_unique(array_map('intval', $playerIds)));
        if (empty($playerIds)) {
            return [];
        }

        if ($metric === 'points_total' || $metric === 'xp_total') {
            $col = $metric === 'points_total' ? 'points' : 'xp';

            return DB::table('points_transactions')->whereIn('player_id', $playerIds)
                ->when($from, fn ($q) => $q->where('created_at', '>=', $from))
                ->when($to, fn ($q) => $q->where('created_at', '<=', $to))
                ->groupBy('player_id')->selectRaw("player_id, SUM({$col}) as v")
                ->pluck('v', 'player_id')->map(fn ($v) => (float) $v)->all();
        }

        if ($metric === 'streak_days') {
            $out = [];
            foreach ($playerIds as $id) {
                $out[$id] = (float) $this->streak($id, $to);
            }

            return array_filter($out);
        }

        $source = $this->source($metric);
        if (! $source) {
            return [];
        }
        [$table, $dateCol, $constraint] = $source;
        $q = DB::table($table)->whereIn('player_id', $playerIds);
        if ($this->col($table, 'deleted_at')) {
            $q->whereNull('deleted_at');
        }
        if ($constraint) {
            $constraint($q);
        }
        if ($from) {
            $q->where($dateCol, '>=', $from);
        }
        if ($to) {
            $q->where($dateCol, '<=', $to);
        }

        return $q->groupBy('player_id')->selectRaw('player_id, COUNT(*) as v')
            ->pluck('v', 'player_id')->map(fn ($v) => (float) $v)->all();
    }

    /** Consecutive days (ending today or yesterday, or at $asOf) with a completed workout. */
    public function streak(int $playerId, ?CarbonInterface $asOf = null): int
    {
        $source = $this->source('workouts_completed');
        if (! $source) {
            return 0;
        }
        [$table, $dateCol, $constraint] = $source;
        $q = DB::table($table)->where('player_id', $playerId);
        if ($constraint) {
            $constraint($q);
        }
        $days = $q->where($dateCol, '>=', now()->subDays(400))
            ->selectRaw("DISTINCT DATE({$dateCol}) as d")->orderByDesc('d')->pluck('d')
            ->map(fn ($d) => Carbon::parse($d)->toDateString())->all();
        if (empty($days)) {
            return 0;
        }
        $set = array_flip($days);
        $cursor = Carbon::instance($asOf ?? now())->startOfDay();
        if (! isset($set[$cursor->toDateString()])) {
            $cursor->subDay(); // streak still alive if the last workout was yesterday
        }
        $streak = 0;
        while (isset($set[$cursor->toDateString()])) {
            $streak++;
            $cursor->subDay();
        }

        return $streak;
    }

    /** all_time | 30d | 7d | week | month → range start (null = unbounded). */
    public static function periodStart(?string $period): ?Carbon
    {
        return match ($period) {
            '30d' => now()->subDays(30),
            '7d' => now()->subDays(7),
            'week' => now()->startOfWeek(),
            'month' => now()->startOfMonth(),
            'year' => now()->startOfYear(),
            default => null,
        };
    }

    private function has(string $table): bool
    {
        return self::$schema['t:'.$table] ??= Schema::hasTable($table);
    }

    private function col(string $table, string $column): bool
    {
        return self::$schema["c:{$table}.{$column}"] ??= ($this->has($table) && Schema::hasColumn($table, $column));
    }
}
