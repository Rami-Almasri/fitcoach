<?php

namespace App\Http\Resources\Training;

use App\Models\ProgressionSuggestion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ProgressionSuggestion */
class ProgressionSuggestionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var ProgressionSuggestion $s */
        $s = $this->resource;

        return [
            'id' => $s->id,
            'player_id' => $s->player_id,
            'player' => $this->whenLoaded('player', fn () => $s->player ? [
                'id' => $s->player->id, 'name' => $s->player->relationLoaded('user') ? $s->player->user?->name : null,
            ] : null),
            'exercise_id' => $s->exercise_id,
            'exercise' => $this->whenLoaded('exercise', fn () => $s->exercise ? ['id' => $s->exercise->id, 'name' => $s->exercise->name] : null),
            'scheduled_workout_id' => $s->scheduled_workout_id,
            'scheduled_date' => $this->whenLoaded('scheduledWorkout', fn () => $s->scheduledWorkout?->scheduled_date?->toDateString()),
            'source_workout_log_id' => $s->source_workout_log_id,
            'program_assignment_id' => $s->program_assignment_id,
            'rule' => $s->rule,
            'reason' => $s->reason,
            'current_weight_kg' => $s->current_weight_kg,
            'suggested_weight_kg' => $s->suggested_weight_kg,
            'details' => $s->details,
            'status' => $s->status,
            'reviewed_at' => $s->reviewed_at?->toIso8601String(),
            'created_at' => $s->created_at?->toIso8601String(),
        ];
    }
}
