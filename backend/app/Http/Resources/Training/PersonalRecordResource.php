<?php

namespace App\Http\Resources\Training;

use App\Models\PersonalRecord;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PersonalRecord */
class PersonalRecordResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var PersonalRecord $r */
        $r = $this->resource;

        return [
            'id' => $r->id,
            'player_id' => $r->player_id,
            'exercise_id' => $r->exercise_id,
            'exercise' => $this->whenLoaded('exercise', fn () => $r->exercise ? [
                'id' => $r->exercise->id, 'name' => $r->exercise->name, 'slug' => $r->exercise->slug,
                'tracking_type' => $r->exercise->tracking_type,
            ] : null),
            'type' => $r->type,
            'value' => $r->value,
            'unit' => $r->unit,
            'reps' => $r->reps,
            'weight_kg' => $r->weight_kg,
            'previous_value' => $r->previous_value,
            'improvement' => $r->previous_value !== null ? round($r->value - $r->previous_value, 2) : null,
            'workout_log_id' => $r->workout_log_id,
            'workout_set_log_id' => $r->workout_set_log_id,
            'achieved_at' => $r->achieved_at?->toIso8601String(),
        ];
    }
}
