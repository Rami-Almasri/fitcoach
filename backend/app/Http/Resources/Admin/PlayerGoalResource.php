<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PlayerGoal */
class PlayerGoalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $goal = $this->relationLoaded('trainingGoal') ? $this->trainingGoal : null;

        return [
            'id' => $this->id,
            'player_id' => $this->player_id,
            'training_goal_id' => $this->training_goal_id,
            'training_goal' => $goal ? ['id' => $goal->id, 'name' => $goal->name, 'icon' => $goal->icon, 'color' => $goal->color] : null,
            'title' => $this->title,
            'is_primary' => (bool) $this->is_primary,
            'target_weight_kg' => $this->target_weight_kg,
            'target_body_fat' => $this->target_body_fat,
            'target_exercise_id' => $this->target_exercise_id,
            'target_value' => $this->target_value,
            'target_unit' => $this->target_unit,
            'target_date' => $this->target_date?->toDateString(),
            'status' => $this->status,
            'achieved_at' => $this->achieved_at?->toIso8601String(),
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
