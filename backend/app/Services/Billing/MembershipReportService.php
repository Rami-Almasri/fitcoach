<?php

namespace App\Services\Billing;

use App\Models\Membership;
use App\Models\MembershipEvent;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

/** Membership KPIs: active, new, cancelled, churn, cohort retention, MRR estimate, plus dashboard summary. */
class MembershipReportService
{
    public function __construct(private RevenueService $revenue)
    {
    }

    public function report(int $gymId, CarbonInterface $from, CarbonInterface $to): array
    {
        $base = fn () => Membership::withoutGymScope()->where('memberships.gym_id', $gymId);

        $active = $base()->whereIn('status', ['active', 'trial', 'past_due'])->count();
        $new = $base()->whereNotIn('status', ['pending'])->whereBetween('starts_at', [$from, $to])->count();
        $cancelled = MembershipEvent::withoutGymScope()->where('gym_id', $gymId)
            ->whereIn('type', ['cancelled', 'expired'])->whereBetween('created_at', [$from, $to])
            ->distinct('membership_id')->count('membership_id');

        // Active at start of range ≈ started before $from and not ended before $from.
        $activeAtStart = $base()->whereNotIn('status', ['pending'])
            ->where('starts_at', '<', $from)
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $from))
            ->count();
        $churn = $activeAtStart > 0 ? round($cancelled / $activeAtStart * 100, 2) : 0.0;

        return [
            'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'active' => $active,
            'by_status' => $base()->selectRaw('status, COUNT(*) as c')->groupBy('status')->pluck('c', 'status'),
            'new' => $new,
            'cancelled' => $cancelled,
            'active_at_start' => $activeAtStart,
            'churn_rate' => $churn,
            'mrr' => $this->mrr($gymId),
            'retention' => $this->cohorts($gymId),
        ];
    }

    /** MRR estimate: live recurring memberships' price normalised per month. */
    public function mrr(int $gymId): float
    {
        return round(Membership::withoutGymScope()->with('plan')
            ->where('gym_id', $gymId)
            ->whereIn('status', ['active', 'past_due'])
            ->get()
            ->sum(fn (Membership $m) => $m->plan ? $m->plan->monthlyValue((float) $m->price) : 0), 2);
    }

    /** Retention by start-month cohort (last 12 months): share still live today. */
    public function cohorts(int $gymId, int $months = 12): array
    {
        $since = now()->subMonths($months - 1)->startOfMonth();
        $rows = Membership::withoutGymScope()->where('gym_id', $gymId)
            ->whereNotIn('status', ['pending'])
            ->where('starts_at', '>=', $since)
            ->selectRaw("DATE_FORMAT(starts_at, '%Y-%m') as cohort, COUNT(*) as started, SUM(CASE WHEN status IN ('active','trial','past_due','paused') THEN 1 ELSE 0 END) as retained")
            ->groupBy('cohort')->orderBy('cohort')->get()->keyBy('cohort');

        $out = [];
        for ($c = $since->copy(); $c->lessThanOrEqualTo(now()); $c->addMonth()) {
            $key = $c->format('Y-m');
            $started = (int) ($rows[$key]->started ?? 0);
            $retained = (int) ($rows[$key]->retained ?? 0);
            $out[] = ['cohort' => $key, 'started' => $started, 'retained' => $retained, 'retention_rate' => $started ? round($retained / $started * 100, 2) : null];
        }

        return $out;
    }

    /** Dashboard widgets data. */
    public function summary(int $gymId): array
    {
        $monthStart = now()->startOfMonth();
        $days = (int) settings()->get('alerts.membership_expiring_days', 7, $gymId);

        return [
            'currency' => $this->revenue->totals($gymId, $monthStart, now())['currency'],
            'revenue_this_month' => $this->revenue->totals($gymId, $monthStart, now()),
            'active_memberships' => Membership::withoutGymScope()->where('gym_id', $gymId)->whereIn('status', ['active', 'trial'])->count(),
            'past_due_memberships' => Membership::withoutGymScope()->where('gym_id', $gymId)->where('status', 'past_due')->count(),
            'cancelled_this_month' => MembershipEvent::withoutGymScope()->where('gym_id', $gymId)->where('type', 'cancelled')
                ->where('created_at', '>=', $monthStart)->distinct('membership_id')->count('membership_id'),
            'expiring_soon' => Membership::withoutGymScope()->where('gym_id', $gymId)->expiringWithin($days)->count(),
            'expiring_window_days' => $days,
            'outstanding' => $this->revenue->outstanding($gymId),
            'mrr' => $this->mrr($gymId),
        ];
    }

    public static function parseRange(?string $from, ?string $to, int $defaultDays = 30): array
    {
        $toDate = $to ? Carbon::parse($to)->endOfDay() : now()->endOfDay();
        $fromDate = $from ? Carbon::parse($from)->startOfDay() : $toDate->copy()->subDays($defaultDays - 1)->startOfDay();

        return [$fromDate, $toDate];
    }
}
