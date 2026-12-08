<?php

namespace App\Http\Controllers\Api\V1\Shared\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Services\Progress\CoachAlertService;
use App\Services\Progress\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class DashboardController extends ApiController
{
    public function __construct(private DashboardService $dashboards, private CoachAlertService $alerts)
    {
    }

    public function coach(Request $request): JsonResponse
    {
        return $this->success($this->dashboards->coach($request->user(), $request));
    }

    public function player(Request $request): JsonResponse
    {
        return $this->success($this->dashboards->player($request->user(), $request));
    }

    /** GET /coach/alerts?filter[type]=&filter[severity]=&per_page= (computed, cached 5 min; ?refresh=1 recomputes). */
    public function alerts(Request $request): JsonResponse
    {
        if ($request->boolean('refresh')) {
            $this->alerts->forget($request->user());
        }
        $all = collect($this->alerts->forUser($request->user()));
        $filters = (array) $request->query('filter', []);
        $items = $all
            ->when($filters['type'] ?? null, fn ($c, $t) => $c->whereIn('type', (array) explode(',', (string) $t)))
            ->when($filters['severity'] ?? null, fn ($c, $s) => $c->whereIn('severity', (array) explode(',', (string) $s)))
            ->when($filters['player_id'] ?? null, fn ($c, $p) => $c->where('player.id', (int) $p))
            ->values();
        $perPage = max(1, min(100, (int) $request->query('per_page', 20)));
        $page = max(1, (int) $request->query('page', 1));
        $paginator = new LengthAwarePaginator($items->forPage($page, $perPage)->values(), $items->count(), $perPage, $page);

        return $this->paginated($paginator, null, ['summary' => $this->alerts->summary($all->all())]);
    }
}
