<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Services\Billing\MembershipReportService;
use App\Services\Billing\RevenueService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingReportController extends ApiController
{
    public function __construct(private RevenueService $revenue, private MembershipReportService $memberships)
    {
    }

    /** GET /admin/reports/revenue?from=2026-01-01&to=2026-03-31&group=day|week|month */
    public function revenue(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'group' => ['nullable', 'in:day,week,month'],
        ]);
        [$from, $to] = MembershipReportService::parseRange($data['from'] ?? null, $data['to'] ?? null);
        if ($from->diffInDays($to) > 1100) {
            return $this->error(__('api.validation_failed'), 422, ['from' => ['Range too large (max 3 years).']]);
        }
        $gymId = $this->gymId();
        $group = $data['group'] ?? ($from->diffInDays($to) > 120 ? 'month' : 'day');

        return $this->success([
            'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString(), 'group' => $group],
            'totals' => $this->revenue->totals($gymId, $from, $to),
            'series' => $this->revenue->series($gymId, $from, $to, $group),
            'by_plan' => $this->revenue->byPlan($gymId, $from, $to),
            'by_provider' => $this->revenue->byProvider($gymId, $from, $to),
            'outstanding' => $this->revenue->outstanding($gymId),
        ]);
    }

    /** GET /admin/reports/memberships?from&to */
    public function memberships(Request $request): JsonResponse
    {
        $data = $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        [$from, $to] = MembershipReportService::parseRange($data['from'] ?? null, $data['to'] ?? null);

        return $this->success($this->memberships->report($this->gymId(), $from, $to));
    }

    /** GET /admin/billing/summary — dashboard widget data. */
    public function summary(): JsonResponse
    {
        return $this->success($this->memberships->summary($this->gymId()));
    }

    private function gymId(): int
    {
        $id = tenant()->id();
        abort_unless($id !== null, 422, 'Select a gym (X-Gym-Id).');

        return $id;
    }
}
