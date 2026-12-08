<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlayerGoalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'player_id' => $this->player_id,
            'title' => $this->title,
            'training_goal' => $this->whenLoaded('trainingGoal', fn () => $this->trainingGoal ? [
                'id' => $this->trainingGoal->id, 'slug' => $this->trainingGoal->slug, 'name' => $this->trainingGoal->name,
            ] : null),
            'is_primary' => $this->is_primary,
            'target_weight_kg' => $this->target_weight_kg,
            'target_body_fat' => $this->target_body_fat,
            'target_value' => $this->target_value,
            'target_unit' => $this->target_unit,
            'target_date' => $this->target_date?->toDateString(),
            'status' => $this->status,
            'achieved_at' => $this->achieved_at?->toIso8601String(),
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
