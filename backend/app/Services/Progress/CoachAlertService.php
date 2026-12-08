<?php

namespace App\Services\Progress;

use App\Models\CheckIn;
use App\Models\MeasurementType;
use App\Models\Player;
use App\Models\PlayerMeasurement;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Computed alerts for a coach's roster (cached 5 min). Thresholds come from settings (alerts.*).
 * Sources owned by other modules (scheduled_workouts, memberships, personal_records, ComplianceService)
 * are used only when present. Alert: {type, severity, player:{id,name,avatar_url}, message_key, data, created_at}.
 */
class CoachAlertService
{
    public const CACHE_SECONDS = 300;

    public function forUser(User $user): array
    {
        $key = 'coach-alerts:'.tenant()->id().':'.$user->id;

        return Cache::remember($key, self::CACHE_SECONDS, fn () => $this->compute($user));
    }

    public function forget(User $user): void
    {
        Cache::forget('coach-alerts:'.tenant()->id().':'.$user->id);
    }

    public function compute(User $user): array
    {
        $players = PlayerAccess::coachedQuery($user)->where('status', 'active')
            ->with('user:id,name,avatar_path')->limit(1000)->get();
        if ($players->isEmpty()) {
            return [];
        }
        $now = now();
        $alerts = collect();
        foreach (['inactive', 'missedWorkouts', 'overdueCheckIns', 'lowCompliance', 'weightChange', 'membershipExpiring', 'newPrs'] as $source) {
            try {
                $alerts = $alerts->concat($this->{$source}($players));
            } catch (\Throwable $e) {
                Log::warning('Coach alert source failed', ['source' => $source, 'error' => $e->getMessage()]);
            }
        }
        $rank = ['critical' => 0, 'warning' => 1, 'info' => 2];

        return $alerts->map(fn ($a) => $a + ['created_at' => $a['created_at'] ?? $now->toIso8601String()])
            ->sortBy(fn ($a) => [$rank[$a['severity']] ?? 3, $a['player']['name'] ?? ''])
            ->values()->all();
    }

    public function summary(array $alerts): array
    {
        $c = collect($alerts);

        return [
            'total' => $c->count(),
            'by_type' => $c->countBy('type')->all(),
            'by_severity' => $c->countBy('severity')->all(),
        ];
    }

    private function alert(string $type, string $severity, Player $p, array $data = [], ?string $at = null): array
    {
        return [
            'type' => $type,
            'severity' => $severity,
            'player' => ['id' => $p->id, 'name' => $p->user?->name, 'avatar_url' => $p->user?->avatar_url],
            'message_key' => "alerts.{$type}",
            'data' => $data,
            'created_at' => $at,
        ];
    }

    private function inactive(Collection $players): Collection
    {
        $days = (int) settings()->get('alerts.inactive_days', 5);
        $cut = now()->subDays($days);

        return $players->filter(fn (Player $p) => ! $p->last_activity_at || $p->last_activity_at->lt($cut))
            ->map(function (Player $p) use ($days) {
                $inactiveDays = $p->last_activity_at ? (int) $p->last_activity_at->diffInDays(now()) : null;

                return $this->alert('inactive', $inactiveDays === null || $inactiveDays >= $days * 2 ? 'critical' : 'warning', $p, [
                    'days' => $inactiveDays, 'threshold_days' => $days, 'last_activity_at' => $p->last_activity_at?->toIso8601String(),
                ]);
            })->values();
    }

    private function missedWorkouts(Collection $players): Collection
    {
        if (! Schema::hasTable('scheduled_workouts') || ! Schema::hasColumn('scheduled_workouts', 'status')) {
            return collect();
        }
        $from = GymClock::today()->subDays(7)->toDateString();
        $today = GymClock::today()->toDateString();
        $counts = DB::table('scheduled_workouts')->whereIn('player_id', $players->pluck('id'))
            ->whereBetween('scheduled_date', [$from, $today])
            ->where(fn ($q) => $q->whereIn('status', ['missed', 'skipped'])->orWhere(fn ($q) => $q->where('status', 'scheduled')->where('scheduled_date', '<', $today)))
            ->when(Schema::hasColumn('scheduled_workouts', 'deleted_at'), fn ($q) => $q->whereNull('deleted_at'))
            ->groupBy('player_id')->selectRaw('player_id, COUNT(*) as c')->pluck('c', 'player_id');

        return $players->filter(fn ($p) => ($counts[$p->id] ?? 0) > 0)
            ->map(fn ($p) => $this->alert('missed_workouts', $counts[$p->id] >= 3 ? 'critical' : 'warning', $p, ['count' => (int) $counts[$p->id], 'days' => 7]))
            ->values();
    }

    private function overdueCheckIns(Collection $players): Collection
    {
        $rows = CheckIn::whereIn('player_id', $players->pluck('id'))->where('status', 'overdue')
            ->groupBy('player_id')->selectRaw('player_id, COUNT(*) as c, MIN(due_at) as oldest')->get()->keyBy('player_id');

        return $players->filter(fn ($p) => $rows->has($p->id))
            ->map(fn ($p) => $this->alert('overdue_checkins', $rows[$p->id]->c >= 2 ? 'critical' : 'warning', $p, [
                'count' => (int) $rows[$p->id]->c, 'oldest_due_at' => (string) $rows[$p->id]->oldest,
            ]))->values();
    }

    private function lowCompliance(Collection $players): Collection
    {
        $class = 'App\\Services\\Training\\ComplianceService';
        if (! class_exists($class) || ! method_exists($class, 'forPlayers')) {
            return collect();
        }
        $threshold = (int) settings()->get('alerts.low_compliance_percent', 60);
        $to = GymClock::today()->toDateString();
        $from = GymClock::today()->subDays(13)->toDateString();
        $result = app($class)->forPlayers($players, $from, $to);
        $byId = $players->keyBy('id');

        return collect($result['players'] ?? [])
            ->filter(fn ($r) => isset($r['compliance_percent']) && $r['compliance_percent'] !== null && $r['compliance_percent'] < $threshold && ($r['assigned'] ?? 1) > 0)
            ->map(fn ($r) => ($p = $byId->get($r['player']['id'] ?? 0))
                ? $this->alert('low_compliance', $r['compliance_percent'] < $threshold / 2 ? 'critical' : 'warning', $p, [
                    'compliance_percent' => $r['compliance_percent'], 'threshold_percent' => $threshold, 'from' => $from, 'to' => $to,
                ]) : null)
            ->filter()->values();
    }

    /** |change| over the last 7 days ≥ alerts.weight_change_percent (latest vs value at/just before window start). */
    private function weightChange(Collection $players): Collection
    {
        $type = MeasurementType::where('slug', MeasurementType::BODY_WEIGHT)->orderByRaw('gym_id IS NULL')->first();
        if (! $type) {
            return collect();
        }
        $threshold = (float) settings()->get('alerts.weight_change_percent', 3.0);
        $windowStart = GymClock::today()->subDays(7)->toDateString();
        $rows = PlayerMeasurement::whereIn('player_id', $players->pluck('id'))->where('measurement_type_id', $type->id)
            ->whereDate('measured_at', '>=', GymClock::today()->subDays(21)->toDateString())
            ->orderBy('measured_at')->orderBy('id')->get(['player_id', 'value', 'measured_at'])->groupBy('player_id');

        return $players->map(function (Player $p) use ($rows, $windowStart, $threshold) {
            $list = $rows->get($p->id);
            if (! $list || $list->count() < 2) {
                return null;
            }
            $latest = $list->last();
            if ($latest->measured_at->toDateString() < $windowStart) {
                return null;
            }
            $baseline = $list->filter(fn ($m) => $m->measured_at->toDateString() <= $windowStart)->last()
                ?? $list->first(fn ($m) => $m->measured_at->toDateString() >= $windowStart);
            if (! $baseline || $baseline === $latest || (float) $baseline->value == 0.0) {
                return null;
            }
            $pct = ($latest->value - $baseline->value) / $baseline->value * 100;
            if (abs($pct) < $threshold) {
                return null;
            }

            return $this->alert('weight_change', abs($pct) >= $threshold * 2 ? 'critical' : 'warning', $p, [
                'percent' => round($pct, 1), 'from_kg' => $baseline->value, 'to_kg' => $latest->value,
                'from_date' => $baseline->measured_at->toDateString(), 'to_date' => $latest->measured_at->toDateString(), 'threshold_percent' => $threshold,
            ]);
        })->filter()->values();
    }

    private function membershipExpiring(Collection $players): Collection
    {
        if (! Schema::hasTable('memberships')) {
            return collect();
        }
        $col = Schema::hasColumn('memberships', 'current_period_end') ? 'current_period_end' : (Schema::hasColumn('memberships', 'ends_at') ? 'ends_at' : null);
        if (! $col) {
            return collect();
        }
        $days = (int) settings()->get('alerts.membership_expiring_days', 7);
        $rows = DB::table('memberships')->whereIn('player_id', $players->pluck('id'))
            ->when(Schema::hasColumn('memberships', 'status'), fn ($q) => $q->where('status', 'active'))
            ->whereBetween($col, [now(), now()->addDays($days)])
            ->groupBy('player_id')->selectRaw("player_id, MIN({$col}) as ends")->pluck('ends', 'player_id');

        return $players->filter(fn ($p) => isset($rows[$p->id]))
            ->map(function ($p) use ($rows) {
                $left = (int) now()->diffInDays(\Carbon\Carbon::parse($rows[$p->id]));

                return $this->alert('membership_expiring', $left <= 2 ? 'critical' : 'warning', $p, ['ends_at' => (string) $rows[$p->id], 'days_left' => $left]);
            })->values();
    }

    private function newPrs(Collection $players): Collection
    {
        if (! Schema::hasTable('personal_records')) {
            return collect();
        }
        $col = Schema::hasColumn('personal_records', 'achieved_at') ? 'achieved_at' : 'created_at';
        $rows = DB::table('personal_records')->whereIn('player_id', $players->pluck('id'))
            ->where($col, '>=', now()->subDays(3))
            ->groupBy('player_id')->selectRaw("player_id, COUNT(*) as c, MAX({$col}) as latest")->get()->keyBy('player_id');

        return $players->filter(fn ($p) => $rows->has($p->id))
            ->map(fn ($p) => $this->alert('new_prs', 'info', $p, ['count' => (int) $rows[$p->id]->c], \Carbon\Carbon::parse($rows[$p->id]->latest)->toIso8601String()))
            ->values();
    }
}
