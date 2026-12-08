<?php

namespace App\Http\Controllers\Api\V1\Player\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Player\Training\Concerns\ResolvesSelfPlayer;
use App\Http\Resources\Training\ScheduledWorkoutResource;
use App\Models\ScheduledWorkout;
use App\Services\Training\TrainingClock;
use App\Services\Training\TrainingPresenter;
use App\Services\Training\WorkoutLogService;
use App\Support\Listing\ListQuery;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Player schedule: today, calendar, prescription detail, skip, history of scheduled sessions. */
class TrainingController extends ApiController
{
    use ResolvesSelfPlayer;

    public function __construct(private TrainingPresenter $presenter)
    {
    }

    public function today(Request $request): JsonResponse
    {
        return $this->success($this->presenter->today($this->me($request)));
    }

    public function schedule(Request $request, TrainingClock $clock): JsonResponse
    {
        $player = $this->me($request);
        $data = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        $today = CarbonImmutable::parse($clock->today($player));
        $from = CarbonImmutable::parse($data['from'] ?? $today->startOfWeek((int) settings('localization.first_day_of_week', 1))->toDateString());
        $to = CarbonImmutable::parse($data['to'] ?? $from->addDays(27)->toDateString());
        if ($from->diffInDays($to) > 93) {
            $to = $from->addDays(93);
        }

        return $this->success([
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'today' => $today->toDateString(),
            'items' => $this->presenter->schedule($player, $from->toDateString(), $to->toDateString()),
        ]);
    }

    public function show(Request $request, int $scheduled): JsonResponse
    {
        $player = $this->me($request);
        $row = ScheduledWorkout::where('player_id', $player->id)->where('status', '!=', 'cancelled')->findOrFail($scheduled);

        return $this->success($this->presenter->scheduledDetail($row, $player));
    }

    public function skip(Request $request, int $scheduled, WorkoutLogService $logs): JsonResponse
    {
        $player = $this->me($request);
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:1000']]);
        $row = ScheduledWorkout::where('player_id', $player->id)->findOrFail($scheduled);
        $row = $logs->skipScheduled($row, $data['reason'] ?? null);

        return $this->success(new ScheduledWorkoutResource($row->load(['workout' => fn ($q) => $q->withCount('exercises')])), __('training.skipped'));
    }

    /** Past scheduled sessions with their outcome (completed / partial / missed / skipped). */
    public function history(Request $request, TrainingClock $clock): JsonResponse
    {
        $player = $this->me($request);
        $today = $clock->today($player);
        $query = ScheduledWorkout::where('player_id', $player->id)
            ->where(fn ($q) => $q->whereIn('status', ['completed', 'partial', 'missed', 'skipped'])
                ->orWhere(fn ($q) => $q->where('status', 'scheduled')->whereDate('scheduled_date', '<', $today)))
            ->with(['workout' => fn ($q) => $q->withCount('exercises'), 'assignment.program', 'completedLog']);
        $list = ListQuery::for($query, $request)
            ->filters(['status' => 'in', 'scheduled_date' => 'date_range', 'program_assignment_id' => 'exact'])
            ->sorts(['scheduled_date'], default: '-scheduled_date');

        return $this->paginated($list->paginate(), ScheduledWorkoutResource::class);
    }
}
