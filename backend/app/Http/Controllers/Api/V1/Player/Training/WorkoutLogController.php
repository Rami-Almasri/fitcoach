<?php

namespace App\Http\Controllers\Api\V1\Player\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Player\Training\Concerns\ListsWorkoutLogs;
use App\Http\Controllers\Api\V1\Player\Training\Concerns\ResolvesSelfPlayer;
use App\Http\Resources\Training\WorkoutLogResource;
use App\Models\Exercise;
use App\Models\Player;
use App\Models\WorkoutExerciseLog;
use App\Models\WorkoutLog;
use App\Models\WorkoutSet;
use App\Models\WorkoutSetLog;
use App\Services\Training\ExerciseHistoryService;
use App\Services\Training\WorkoutLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Workout execution & logging for the authenticated player. */
class WorkoutLogController extends ApiController
{
    use ListsWorkoutLogs, ResolvesSelfPlayer;

    public function __construct(private WorkoutLogService $service)
    {
    }

    private function myLog(Player $player, int $id): WorkoutLog
    {
        return WorkoutLog::where('player_id', $player->id)->findOrFail($id);
    }

    private function myExerciseLog(WorkoutLog $log, int $id): WorkoutExerciseLog
    {
        return WorkoutExerciseLog::where('workout_log_id', $log->id)->findOrFail($id);
    }

    private function detail(WorkoutLog $log, int $status = 200, ?string $message = null, array $extra = []): JsonResponse
    {
        $log = WorkoutLog::with(WorkoutLogResource::detailRelations())->findOrFail($log->id);

        return $this->success(new WorkoutLogResource($log), $message, $status, $extra);
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated($this->logListQuery($this->me($request), $request)->paginate(), WorkoutLogResource::class);
    }

    public function show(Request $request, int $log): JsonResponse
    {
        return $this->detail($this->myLog($this->me($request), $log));
    }

    /** Start (idempotent): same idempotency_key or an in-progress log for the same scheduled workout → existing log, 200. */
    public function start(Request $request): JsonResponse
    {
        $data = $request->validate([
            'idempotency_key' => ['required', 'string', 'min:8', 'max:64'],
            'scheduled_workout_id' => ['nullable', 'integer'],
            'workout_id' => ['nullable', 'integer'],
            'started_at' => ['nullable', 'date', 'before_or_equal:'.now()->addMinutes(10)->toIso8601String()],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $result = $this->service->start($this->me($request), $data);

        return $this->detail($result['log'], $result['created'] ? 201 : 200, __('training.log_started'), ['meta' => ['created' => $result['created']]]);
    }

    /** PUT /player/workout-logs/{log}/sets — upsert by (exercise_log_id, set_number); safe to retry. */
    public function upsertSet(Request $request, int $log): JsonResponse
    {
        $model = $this->myLog($this->me($request), $log);
        $data = $request->validate([
            'exercise_log_id' => ['required', 'integer'],
            'set_number' => ['required', 'integer', 'between:1,100'],
            'set_type' => ['nullable', 'string', 'in:'.implode(',', WorkoutSet::TYPES)],
            'reps' => ['nullable', 'integer', 'between:0,1000'],
            'weight_kg' => ['nullable', 'numeric', 'between:0,1000'],
            'duration_seconds' => ['nullable', 'integer', 'between:0,86400'],
            'distance_m' => ['nullable', 'numeric', 'between:0,1000000'],
            'rpe' => ['nullable', 'numeric', 'between:1,10'],
            'rir' => ['nullable', 'integer', 'between:0,10'],
            'notes' => ['nullable', 'string', 'max:500'],
            'completed_at' => ['nullable', 'date'],
        ]);
        $exerciseLog = $this->myExerciseLog($model, (int) $data['exercise_log_id']);
        $set = $this->service->upsertSet($model, $exerciseLog, $data);

        return $this->success(ExerciseHistoryService::setArray($set) + ['exercise_log_id' => $exerciseLog->id],
            __('training.set_saved'), $set->wasRecentlyCreated ? 201 : 200);
    }

    public function deleteSet(Request $request, int $log, int $set): JsonResponse
    {
        $model = $this->myLog($this->me($request), $log);
        $row = WorkoutSetLog::whereIn('exercise_log_id', WorkoutExerciseLog::where('workout_log_id', $model->id)->select('id'))->findOrFail($set);
        $this->service->deleteSet($model, $row);

        return $this->noContent(__('training.set_deleted'));
    }

    public function addExercise(Request $request, int $log): JsonResponse
    {
        $model = $this->myLog($this->me($request), $log);
        $data = $request->validate(['exercise_id' => ['required', 'integer'], 'notes' => ['nullable', 'string', 'max:1000']]);
        $exercise = Exercise::findOrFail($data['exercise_id']);
        $this->service->addExercise($model, $exercise, $data['notes'] ?? null);

        return $this->detail($model, 201, __('training.exercise_added'));
    }

    public function skip(Request $request, int $log, int $exerciseLog): JsonResponse
    {
        $model = $this->myLog($this->me($request), $log);
        $data = $request->validate(['skipped' => ['sometimes', 'boolean'], 'notes' => ['nullable', 'string', 'max:1000']]);
        $this->service->skip($model, $this->myExerciseLog($model, $exerciseLog), $data['skipped'] ?? true, $data['notes'] ?? null);

        return $this->detail($model, 200, __('training.exercise_skipped'));
    }

    public function substitute(Request $request, int $log, int $exerciseLog): JsonResponse
    {
        $model = $this->myLog($this->me($request), $log);
        $data = $request->validate(['exercise_id' => ['required', 'integer']]);
        $this->service->substitute($model, $this->myExerciseLog($model, $exerciseLog), (int) $data['exercise_id']);

        return $this->detail($model, 200, __('training.exercise_substituted'));
    }

    /** Idempotent: completing twice returns the same log (200) without new PRs/events. */
    public function complete(Request $request, int $log): JsonResponse
    {
        $model = $this->myLog($this->me($request), $log);
        $data = $request->validate([
            'completed_at' => ['nullable', 'date', 'before_or_equal:'.now()->addMinutes(10)->toIso8601String()],
            'duration_seconds' => ['nullable', 'integer', 'between:0,86400'],
            'rpe_session' => ['nullable', 'numeric', 'between:1,10'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $result = $this->service->complete($model, $data);

        return $this->detail($result['log'], 200, __('training.log_completed'), ['meta' => [
            'newly_completed' => $result['created'],
            'new_personal_records' => $result['records']->count(),
        ]]);
    }

    public function abandon(Request $request, int $log): JsonResponse
    {
        $model = $this->myLog($this->me($request), $log);
        $data = $request->validate(['notes' => ['nullable', 'string', 'max:2000']]);
        $this->service->abandon($model, $data['notes'] ?? null);

        return $this->detail($model, 200, __('training.log_abandoned'));
    }
}
