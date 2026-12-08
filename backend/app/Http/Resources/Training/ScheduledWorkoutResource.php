<?php

namespace App\Http\Resources\Training;

use App\Models\ScheduledWorkout;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Calendar / list representation of a scheduled workout. @mixin ScheduledWorkout */
class ScheduledWorkoutResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var ScheduledWorkout $s */
        $s = $this->resource;
        $w = $s->relationLoaded('workout') ? $s->workout : null;
        $a = $s->relationLoaded('assignment') ? $s->assignment : null;

        return [
            'id' => $s->id,
            'scheduled_date' => $s->scheduled_date?->toDateString(),
            'status' => $s->status,
            'week_number' => $s->week_number,
            'day_number' => $s->day_number,
            'order' => $s->order,
            'notes' => $s->notes,
            'player_id' => $s->player_id,
            'program_assignment_id' => $s->program_assignment_id,
            'program' => $a && $a->relationLoaded('program') && $a->program
                ? ['id' => $a->program->id, 'name' => $a->program->name, 'assignment_status' => $a->status]
                : null,
            'workout' => $w ? [
                'id' => $w->id,
                'name' => $w->name,
                'description' => $w->description,
                'difficulty' => $w->difficulty,
                'estimated_duration_minutes' => $w->estimated_duration_minutes,
                'notes' => $w->notes,
                'exercise_count' => $w->exercises_count ?? ($w->relationLoaded('exercises') ? $w->exercises->count() : null),
            ] : null,
            'completed_workout_log_id' => $s->completed_workout_log_id,
            'completed_log' => $this->whenLoaded('completedLog', fn () => $s->completedLog ? [
                'id' => $s->completedLog->id,
                'completed_at' => $s->completedLog->completed_at?->toIso8601String(),
                'duration_seconds' => $s->completedLog->duration_seconds,
                'total_volume_kg' => $s->completedLog->total_volume_kg,
                'total_sets' => $s->completedLog->total_sets,
            ] : null),
        ];
    }
}
