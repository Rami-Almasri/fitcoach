<?php

namespace App\Http\Resources\Training;

use App\Models\WorkoutLog;
use App\Services\Training\ExerciseHistoryService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin WorkoutLog */
class WorkoutLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var WorkoutLog $l */
        $l = $this->resource;

        return [
            'id' => $l->id,
            'status' => $l->status,
            'player_id' => $l->player_id,
            'scheduled_workout_id' => $l->scheduled_workout_id,
            'workout_id' => $l->workout_id,
            'workout' => $this->whenLoaded('workout', fn () => $l->workout ? ['id' => $l->workout->id, 'name' => $l->workout->name] : null),
            'started_at' => $l->started_at?->toIso8601String(),
            'completed_at' => $l->completed_at?->toIso8601String(),
            'duration_seconds' => $l->duration_seconds,
            'total_volume_kg' => $l->total_volume_kg,
            'total_sets' => $l->total_sets,
            'total_reps' => $l->total_reps,
            'rpe_session' => $l->rpe_session,
            'notes' => $l->notes,
            'idempotency_key' => $l->idempotency_key,
            'exercises' => $this->whenLoaded('exerciseLogs', fn () => $l->exerciseLogs->map(fn ($el) => [
                'id' => $el->id,
                'exercise_id' => $el->exercise_id,
                'exercise' => $el->relationLoaded('exercise') && $el->exercise ? (new ExerciseBriefResource($el->exercise))->resolve() : null,
                'workout_exercise_id' => $el->workout_exercise_id,
                'substituted_from' => $el->relationLoaded('substitutedFrom') && $el->substitutedFrom
                    ? ['id' => $el->substitutedFrom->id, 'name' => $el->substitutedFrom->name] : null,
                'substituted_from_exercise_id' => $el->substituted_from_exercise_id,
                'order' => $el->order,
                'skipped' => $el->skipped,
                'notes' => $el->notes,
                'sets' => $el->relationLoaded('setLogs') ? $el->setLogs->map(fn ($s) => ExerciseHistoryService::setArray($s))->values()->all() : [],
            ])->values()->all()),
            'personal_records' => $this->whenLoaded('personalRecords', fn () => PersonalRecordResource::collection($l->personalRecords)->resolve()),
            'created_at' => $l->created_at?->toIso8601String(),
            'updated_at' => $l->updated_at?->toIso8601String(),
        ];
    }

    public static function detailRelations(): array
    {
        return [
            'workout:id,name',
            'exerciseLogs.exercise' => fn ($q) => $q->withTrashed(),
            'exerciseLogs.exercise.primaryMuscles',
            'exerciseLogs.substitutedFrom:id,name',
            'exerciseLogs.setLogs',
            'personalRecords.exercise:id,name,slug,tracking_type',
        ];
    }
}
