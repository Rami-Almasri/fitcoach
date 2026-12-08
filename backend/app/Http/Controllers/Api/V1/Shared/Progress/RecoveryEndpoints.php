<?php

namespace App\Http\Controllers\Api\V1\Shared\Progress;

use App\Models\DailyMetric;
use App\Models\Player;
use App\Models\RecoveryLog;
use App\Services\Progress\GymClock;
use App\Services\Progress\ReadinessService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Read endpoints for recovery logs & daily metrics shared by player and coach portals. */
trait RecoveryEndpoints
{
    protected function recoveryList(Request $request, Player $player): JsonResponse
    {
        $q = ListQuery::for(RecoveryLog::query()->where('player_id', $player->id), $request)
            ->filters(['log_date' => 'date_range'])
            ->sorts(['log_date'], default: '-log_date');
        $page = $q->paginate();
        $svc = app(ReadinessService::class);
        $page->setCollection($page->getCollection()->map(fn ($l) => $svc->present($l)));

        return $this->paginated($page);
    }

    protected function recoveryTrend(Request $request, Player $player): JsonResponse
    {
        $days = (int) ($request->validate(['days' => ['nullable', 'integer', 'between:7,365']])['days'] ?? 30);
        $svc = app(ReadinessService::class);

        return $this->success([
            'today' => $svc->today($player),
            'points' => $svc->trend($player, $days ?: 30),
            'is_estimate' => true,
            'disclaimer' => __('progress.readiness_disclaimer'),
        ]);
    }

    protected function metricsList(Request $request, Player $player): JsonResponse
    {
        $data = $request->validate([
            'metric' => ['nullable', 'in:'.implode(',', DailyMetric::METRICS)],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);
        $to = $data['to'] ?? GymClock::today()->toDateString();
        $from = $data['from'] ?? GymClock::date($to)->subDays(29)->toDateString();
        $rows = DailyMetric::where('player_id', $player->id)
            ->when($data['metric'] ?? null, fn ($q, $m) => $q->where('metric', $m))
            ->whereDate('date', '>=', $from)->whereDate('date', '<=', $to)
            ->orderBy('date')->limit(3000)->get();

        // Prefer integration values over manual ones for the same day+metric.
        $series = $rows->groupBy('metric')->map(fn ($list, $metric) => [
            'metric' => $metric,
            'points' => $list->groupBy(fn ($r) => $r->date->toDateString())
                ->map(fn ($day, $date) => ['date' => $date, 'value' => ($day->firstWhere('source', '!=', 'manual') ?? $day->first())->value,
                    'source' => ($day->firstWhere('source', '!=', 'manual') ?? $day->first())->source])
                ->values()->all(),
        ])->values()->all();

        return $this->success(['from' => $from, 'to' => $to, 'series' => $series]);
    }
}
