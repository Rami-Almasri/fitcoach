<?php

namespace App\Services\Training;

use App\Models\Player;
use App\Models\ScheduledWorkout;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Training compliance from scheduled workouts that are DUE (date before today, or already resolved).
 *
 *   completed_over_assigned            = completed / assigned
 *   completed_or_partial_over_assigned = (completed + partial × compliance.partial_weight) / assigned
 *
 * assigned = completed + partial + missed + skipped (+ past-dated still "scheduled"); cancelled rows and future
 * rows are excluded, as are still-scheduled rows of paused assignments.
 */
class ComplianceService
{
    public function __construct(private TrainingClock $clock)
    {
    }

    public static function percent(array $counts, ?int $gymId = null): ?float
    {
        $assigned = $counts['assigned'] ?? 0;
        if ($assigned <= 0) {
            return null;
        }
        $formula = (string) settings()->get('compliance.formula', 'completed_over_assigned', $gymId);
        $weight = (float) settings()->get('compliance.partial_weight', 0.5, $gymId);
        $done = $formula === 'completed_or_partial_over_assigned'
            ? ($counts['completed'] ?? 0) + ($counts['partial'] ?? 0) * $weight
            : ($counts['completed'] ?? 0);

        return round(min(100, $done / $assigned * 100), 1);
    }

    /** Base query of due, countable rows for the given players (one today per player is approximated by the max tz). */
    private function dueQuery(array $playerIds, string $from, string $to, string $today)
    {
        return ScheduledWorkout::query()
            ->whereIn('scheduled_workouts.player_id', $playerIds)
            ->whereBetween('scheduled_workouts.scheduled_date', [$from, $to])
            ->whereIn('scheduled_workouts.status', ScheduledWorkout::COUNTABLE)
            ->where(fn ($q) => $q->where('scheduled_workouts.status', '!=', 'scheduled')
                ->orWhere(fn ($q) => $q->whereDate('scheduled_workouts.scheduled_date', '<', $today)
                    ->where(fn ($q) => $q->whereNull('scheduled_workouts.program_assignment_id')
                        ->orWhereHas('assignment', fn ($a) => $a->where('status', '!=', 'paused')))));
    }

    private function counts(Collection $byStatus): array
    {
        $c = [
            'completed' => (int) ($byStatus['completed'] ?? 0),
            'partial' => (int) ($byStatus['partial'] ?? 0),
            'missed' => (int) ($byStatus['missed'] ?? 0) + (int) ($byStatus['scheduled'] ?? 0),
            'skipped' => (int) ($byStatus['skipped'] ?? 0),
        ];
        $c['assigned'] = array_sum($c);

        return $c;
    }

    public function forPlayer(Player $player, string $from, string $to): array
    {
        $today = $this->clock->today($player);
        $byStatus = $this->dueQuery([$player->id], $from, $to, $today)
            ->selectRaw('scheduled_workouts.status, COUNT(*) as c')->groupBy('scheduled_workouts.status')->pluck('c', 'status');
        $counts = $this->counts($byStatus);

        return ['from' => $from, 'to' => $to] + $counts + ['compliance_percent' => self::percent($counts, $player->gym_id)];
    }

    /** Buckets: day | week | month between from/to. */
    public function series(Player $player, string $from, string $to, string $granularity = 'week'): array
    {
        $today = $this->clock->today($player);
        $rows = $this->dueQuery([$player->id], $from, $to, $today)
            ->get(['scheduled_workouts.scheduled_date', 'scheduled_workouts.status']);
        $weekStart = (int) settings('localization.first_day_of_week', 1);

        $buckets = [];
        foreach ($rows as $row) {
            $d = CarbonImmutable::parse($row->scheduled_date->toDateString());
            $key = match ($granularity) {
                'day' => $d->toDateString(),
                'month' => $d->format('Y-m'),
                default => $d->startOfWeek($weekStart)->toDateString(),
            };
            $buckets[$key][$row->status] = ($buckets[$key][$row->status] ?? 0) + 1;
        }
        ksort($buckets);

        return collect($buckets)->map(function ($byStatus, $key) use ($player) {
            $counts = $this->counts(collect($byStatus));

            return ['period' => $key] + $counts + ['compliance_percent' => self::percent($counts, $player->gym_id)];
        })->values()->all();
    }

    /** Aggregate + per-player compliance for a set of players (e.g. a coach's roster). */
    public function forPlayers(Collection $players, string $from, string $to): array
    {
        if ($players->isEmpty()) {
            return ['from' => $from, 'to' => $to, 'aggregate' => $this->counts(collect()) + ['compliance_percent' => null], 'players' => []];
        }
        // Use the latest "today" across timezones of the roster's gym (all players share a gym in tenant context).
        $today = $this->clock->today($players->first());
        $rows = $this->dueQuery($players->pluck('id')->all(), $from, $to, $today)
            ->selectRaw('scheduled_workouts.player_id, scheduled_workouts.status, COUNT(*) as c')
            ->groupBy('scheduled_workouts.player_id', 'scheduled_workouts.status')
            ->get();

        $grouped = $rows->groupBy('player_id');
        $gymId = $players->first()->gym_id;
        $perPlayer = $players->map(function (Player $p) use ($grouped, $gymId) {
            $counts = $this->counts(($grouped->get($p->id) ?? collect())->pluck('c', 'status'));

            return [
                'player' => ['id' => $p->id, 'name' => $p->user?->name],
            ] + $counts + ['compliance_percent' => self::percent($counts, $gymId)];
        })->values();

        $agg = $this->counts($rows->groupBy('status')->map(fn ($g) => $g->sum('c')));

        return [
            'from' => $from,
            'to' => $to,
            'aggregate' => $agg + ['compliance_percent' => self::percent($agg, $gymId)],
            'players' => $perPlayer->sortBy(fn ($r) => $r['compliance_percent'] ?? 101)->values()->all(),
        ];
    }

    /** Consecutive local days (ending today or yesterday) with at least one completed log. */
    public function streak(Player $player): int
    {
        $tz = $this->clock->timezoneFor($player);
        $dates = DB::table('workout_logs')->where('player_id', $player->id)->where('status', 'completed')
            ->where('completed_at', '>=', now()->subDays(400))
            ->orderByDesc('completed_at')->pluck('completed_at')
            ->map(fn ($c) => CarbonImmutable::parse($c, 'UTC')->setTimezone($tz)->toDateString())
            ->unique()->values();
        if ($dates->isEmpty()) {
            return 0;
        }
        $day = CarbonImmutable::now($tz)->startOfDay();
        if ($dates->first() !== $day->toDateString()) {
            $day = $day->subDay();
            if ($dates->first() !== $day->toDateString()) {
                return 0;
            }
        }
        $set = array_flip($dates->all());
        $streak = 0;
        while (isset($set[$day->toDateString()])) {
            $streak++;
            $day = $day->subDay();
        }

        return $streak;
    }
}
