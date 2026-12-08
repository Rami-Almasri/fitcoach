<?php

namespace App\Http\Controllers\Api\V1\Coach\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Coach\Training\Concerns\ResolvesTrainingModels;
use App\Http\Resources\Training\ProgramAssignmentResource;
use App\Http\Resources\Training\ScheduledWorkoutResource;
use App\Models\Player;
use App\Models\ProgramAssignment;
use App\Models\ScheduledWorkout;
use App\Models\User;
use App\Services\Training\ProgramAssignmentService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Assignment management + schedule operations for coaches. */
class ProgramAssignmentController extends ApiController
{
    use ResolvesTrainingModels;

    public function __construct(private ProgramAssignmentService $service)
    {
    }

    private function assignment(User $user, int $id): ProgramAssignment
    {
        $assignment = ProgramAssignment::findOrFail($id);
        $player = Player::findOrFail($assignment->player_id);
        abort_unless($this->access()->canAccessPlayer($user, $player), 403);

        return $assignment;
    }

    private function present(ProgramAssignment $a, int $status = 200, ?string $message = null): JsonResponse
    {
        $a->load(['program', 'player.user', 'assigner:id,name']);
        $a->setAttribute('progress_stats', $this->service->progress($a));

        return $this->success(new ProgramAssignmentResource($a), $message, $status);
    }

    public function forPlayer(Request $request, int $player): JsonResponse
    {
        $model = $this->coachPlayer($request->user(), $player);
        $list = ListQuery::for(ProgramAssignment::where('player_id', $model->id)->with(['program', 'assigner:id,name']), $request)
            ->filters(['status' => 'in', 'program_id' => 'exact'])
            ->sorts(['start_date', 'created_at'], default: '-start_date');

        return $this->paginated($list->paginate(), ProgramAssignmentResource::class);
    }

    public function show(Request $request, int $assignment): JsonResponse
    {
        return $this->present($this->assignment($request->user(), $assignment));
    }

    public function pause(Request $request, int $assignment): JsonResponse
    {
        $a = $this->service->pause($this->assignment($request->user(), $assignment));

        return $this->present($a, 200, __('training.assignment_paused'));
    }

    public function resume(Request $request, int $assignment): JsonResponse
    {
        $a = $this->service->resume($this->assignment($request->user(), $assignment));

        return $this->present($a, 200, __('training.assignment_resumed'));
    }

    public function cancel(Request $request, int $assignment): JsonResponse
    {
        $a = $this->service->cancel($this->assignment($request->user(), $assignment));

        return $this->present($a, 200, __('training.assignment_cancelled'));
    }

    public function replace(Request $request, int $assignment): JsonResponse
    {
        $old = $this->assignment($request->user(), $assignment);
        $data = $request->validate([
            'program_id' => ['required', 'integer'],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $program = $this->viewableProgram($request->user(), (int) $data['program_id']);
        $result = $this->service->replace($old, $program, $data['start_date'] ?? null, $request->user(), $data['notes'] ?? null);

        return $this->present($result['assignment'], 201, __('training.assignment_replaced'));
    }

    public function schedule(Request $request, int $player): JsonResponse
    {
        $model = $this->coachPlayer($request->user(), $player);
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        abort_if(now()->parse($data['from'])->diffInDays(now()->parse($data['to'])) > 93, 422, 'Range too large.');
        $items = ScheduledWorkout::where('player_id', $model->id)
            ->where('status', '!=', 'cancelled')
            ->whereBetween('scheduled_date', [$data['from'], $data['to']])
            ->with(['workout' => fn ($q) => $q->withCount('exercises'), 'assignment.program', 'completedLog'])
            ->orderBy('scheduled_date')->orderBy('order')->limit(500)->get();

        return $this->success(ScheduledWorkoutResource::collection($items)->resolve($request));
    }

    public function reschedule(Request $request, int $scheduled): JsonResponse
    {
        $data = $request->validate(['date' => ['required', 'date_format:Y-m-d']]);
        $model = ScheduledWorkout::findOrFail($scheduled);
        $this->coachPlayer($request->user(), $model->player_id);
        $model = $this->service->reschedule($model, $data['date']);
        $model->load(['workout' => fn ($q) => $q->withCount('exercises'), 'assignment.program']);

        return $this->success(new ScheduledWorkoutResource($model), __('training.rescheduled'));
    }
}
