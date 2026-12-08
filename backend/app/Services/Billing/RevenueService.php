<?php

namespace App\Services\Billing;

use App\Models\Invoice;
use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\Refund;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Generic revenue aggregation over `payments` / `refunds`. Reusable by other modules
 * (e.g. marketplace coach revenue) via the $filters argument:
 *   ['payable_type' => 'program_purchase', 'player_id' => 5, 'provider' => 'stripe', 'payable_ids' => [..]]
 *
 * Gross = collected payments (succeeded/refunded/partially_refunded) by paid_at;
 * refunds = refunds created in the range; net = gross - refunds.
 */
class RevenueService
{
    public function totals(int $gymId, CarbonInterface $from, CarbonInterface $to, array $filters = []): array
    {
        $gross = (float) $this->payments($gymId, $from, $to, $filters)->sum('amount');
        $count = (int) $this->payments($gymId, $from, $to, $filters)->count();
        $refunds = (float) $this->refunds($gymId, $from, $to, $filters)->sum('refunds.amount');

        return [
            'gross' => round($gross, 2),
            'refunds' => round($refunds, 2),
            'net' => round($gross - $refunds, 2),
            'payments_count' => $count,
            'currency' => $this->currency($gymId),
        ];
    }

    /** Time series grouped by day|week|month (keys: 2026-01-31 | 2026-W05 | 2026-01). */
    public function series(int $gymId, CarbonInterface $from, CarbonInterface $to, string $group = 'day', array $filters = []): array
    {
        $format = match ($group) {
            'week' => '%x-W%v',
            'month' => '%Y-%m',
            default => '%Y-%m-%d',
        };
        $gross = $this->payments($gymId, $from, $to, $filters)
            ->selectRaw("DATE_FORMAT(paid_at, '{$format}') as bucket, SUM(amount) as total, COUNT(*) as cnt")
            ->groupBy('bucket')->pluck('total', 'bucket');
        $counts = $this->payments($gymId, $from, $to, $filters)
            ->selectRaw("DATE_FORMAT(paid_at, '{$format}') as bucket, COUNT(*) as cnt")
            ->groupBy('bucket')->pluck('cnt', 'bucket');
        $refunds = $this->refunds($gymId, $from, $to, $filters)
            ->selectRaw("DATE_FORMAT(refunds.created_at, '{$format}') as bucket, SUM(refunds.amount) as total")
            ->groupBy('bucket')->pluck('total', 'bucket');

        $buckets = [];
        $cursor = $from->copy()->startOfDay();
        while ($cursor->lessThanOrEqualTo($to)) {
            $key = match ($group) {
                'week' => $cursor->format('o-\WW'),
                'month' => $cursor->format('Y-m'),
                default => $cursor->format('Y-m-d'),
            };
            $buckets[$key] = true;
            $cursor = match ($group) {
                'week' => $cursor->addWeek(),
                'month' => $cursor->startOfMonth()->addMonth(),
                default => $cursor->addDay(),
            };
        }

        return collect(array_keys($buckets))->map(function ($key) use ($gross, $refunds, $counts) {
            $g = (float) ($gross[$key] ?? 0);
            $r = (float) ($refunds[$key] ?? 0);

            return ['period' => $key, 'gross' => round($g, 2), 'refunds' => round($r, 2), 'net' => round($g - $r, 2), 'payments_count' => (int) ($counts[$key] ?? 0)];
        })->values()->all();
    }

    public function byPlan(int $gymId, CarbonInterface $from, CarbonInterface $to): array
    {
        $rows = $this->payments($gymId, $from, $to, ['payable_type' => 'membership'])
            ->join('memberships', 'memberships.id', '=', 'payments.payable_id')
            ->selectRaw('memberships.plan_id, SUM(payments.amount) as total, COUNT(*) as cnt')
            ->groupBy('memberships.plan_id')
            ->get();
        $plans = MembershipPlan::withoutGymScope()->withTrashed()->whereIn('id', $rows->pluck('plan_id'))->get()->keyBy('id');

        return $rows->map(fn ($r) => [
            'plan_id' => (int) $r->plan_id,
            'plan_name' => $plans->get($r->plan_id)?->name,
            'gross' => round((float) $r->total, 2),
            'payments_count' => (int) $r->cnt,
        ])->sortByDesc('gross')->values()->all();
    }

    public function byProvider(int $gymId, CarbonInterface $from, CarbonInterface $to): array
    {
        return $this->payments($gymId, $from, $to)
            ->selectRaw('provider, method, SUM(amount) as total, COUNT(*) as cnt')
            ->groupBy('provider', 'method')
            ->get()
            ->map(fn ($r) => ['provider' => $r->provider, 'method' => $r->method, 'gross' => round((float) $r->total, 2), 'payments_count' => (int) $r->cnt])
            ->values()->all();
    }

    /** Open balances = open/uncollectible invoices (total - amount_paid). */
    public function outstanding(int $gymId): array
    {
        $row = Invoice::withoutGymScope()->where('gym_id', $gymId)->whereIn('status', ['open', 'uncollectible'])
            ->selectRaw('COUNT(*) as cnt, COALESCE(SUM(total - amount_paid), 0) as balance, COALESCE(SUM(CASE WHEN due_date < CURDATE() THEN total - amount_paid ELSE 0 END), 0) as overdue')
            ->first();

        return [
            'invoices_count' => (int) $row->cnt,
            'balance' => round((float) $row->balance, 2),
            'overdue' => round((float) $row->overdue, 2),
            'currency' => $this->currency($gymId),
        ];
    }

    public function payments(int $gymId, CarbonInterface $from, CarbonInterface $to, array $filters = []): Builder
    {
        return Payment::withoutGymScope()
            ->where('payments.gym_id', $gymId)
            ->whereIn('payments.status', Payment::COLLECTED)
            ->whereBetween('payments.paid_at', [$from, $to])
            ->when($filters['payable_type'] ?? null, fn ($q, $v) => $q->where('payments.payable_type', $v))
            ->when($filters['payable_ids'] ?? null, fn ($q, $v) => $q->whereIn('payments.payable_id', (array) $v))
            ->when($filters['player_id'] ?? null, fn ($q, $v) => $q->where('payments.player_id', $v))
            ->when($filters['provider'] ?? null, fn ($q, $v) => $q->where('payments.provider', $v));
    }

    public function refunds(int $gymId, CarbonInterface $from, CarbonInterface $to, array $filters = []): Builder
    {
        return Refund::withoutGymScope()
            ->join('payments', 'payments.id', '=', 'refunds.payment_id')
            ->where('refunds.gym_id', $gymId)
            ->where('refunds.status', 'succeeded')
            ->whereBetween('refunds.created_at', [$from, $to])
            ->when($filters['payable_type'] ?? null, fn ($q, $v) => $q->where('payments.payable_type', $v))
            ->when($filters['payable_ids'] ?? null, fn ($q, $v) => $q->whereIn('payments.payable_id', (array) $v))
            ->when($filters['player_id'] ?? null, fn ($q, $v) => $q->where('payments.player_id', $v))
            ->when($filters['provider'] ?? null, fn ($q, $v) => $q->where('payments.provider', $v));
    }

    private function currency(int $gymId): ?string
    {
        return DB::table('gyms')->where('id', $gymId)->value('currency');
    }
}
