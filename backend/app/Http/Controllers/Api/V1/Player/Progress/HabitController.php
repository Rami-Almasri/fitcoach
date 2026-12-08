<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Models\HabitAssignment;
use App\Services\Progress\GymClock;
use App\Services\Progress\HabitService;
use App\Services\Progress\PlayerAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HabitController extends ApiController
{
    public function __construct(private HabitService $habits)
    {
    }

    public function today(Request $request): JsonResponse
    {
        return $this->success($this->habits->today(PlayerAccess::self($request->user())));
    }

    /** Body: {date?: Y-m-d (default today), value?: number, completed?: bool, note?: string} — upsert for the date. */
    public function log(Request $request, HabitAssignment $assignment): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        abort_unless($assignment->player_id === $player->id, 404);
        $data = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'value' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'completed' => ['nullable', 'boolean'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);
        abort_if(! array_key_exists('value', $data) && ! array_key_exists('completed', $data), 422, __('api.validation_failed'));
        $log = $this->habits->log($assignment, $data);

        return $this->success([
            'id' => $log->id, 'assignment_id' => $assignment->id, 'date' => $log->log_date->toDateString(),
            'value' => $log->value, 'completed' => $log->completed, 'note' => $log->note,
        ], __('api.saved'));
    }

    public function history(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $data = $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $to = $data['to'] ?? GymClock::today()->toDateString();
        $from = $data['from'] ?? GymClock::date($to)->subDays(27)->toDateString();
        abort_if(GymClock::date($from)->diffInDays(GymClock::date($to)) > 366, 422, __('api.validation_failed'));

        return $this->success(['from' => $from, 'to' => $to, 'habits' => $this->habits->history($player, $from, $to)]);
    }
}
