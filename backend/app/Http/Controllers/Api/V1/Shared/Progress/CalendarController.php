<?php

namespace App\Http\Controllers\Api\V1\Shared\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Services\Progress\CalendarService;
use App\Services\Progress\GymClock;
use App\Services\Progress\PlayerAccess;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** GET /coach/calendar and /player/calendar ?from=Y-m-d&to=Y-m-d (gym-local days, max 92 days). */
class CalendarController extends ApiController
{
    public function __construct(private CalendarService $calendar)
    {
    }

    public function coach(Request $request): JsonResponse
    {
        [$from, $to] = $this->range($request);

        return $this->success($this->calendar->forCoach($request->user(), $from, $to), null, 200, ['meta' => $this->meta($from, $to)]);
    }

    public function player(Request $request): JsonResponse
    {
        [$from, $to] = $this->range($request);

        return $this->success($this->calendar->forPlayer(PlayerAccess::self($request->user()), $from, $to), null, 200, ['meta' => $this->meta($from, $to)]);
    }

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable} */
    private function range(Request $request): array
    {
        $data = $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $from = GymClock::date($data['from'] ?? null) ?? GymClock::today()->startOfWeek();
        $to = (GymClock::date($data['to'] ?? null) ?? $from->addDays(6))->endOfDay();
        abort_if($from->diffInDays($to) > 92, 422, __('api.validation_failed'));

        return [$from, $to];
    }

    private function meta(CarbonImmutable $from, CarbonImmutable $to): array
    {
        return ['from' => $from->toDateString(), 'to' => $to->toDateString(), 'timezone' => GymClock::tz()];
    }
}
