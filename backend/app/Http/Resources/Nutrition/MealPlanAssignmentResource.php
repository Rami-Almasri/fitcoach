<?php

namespace App\Http\Resources\Nutrition;

use App\Models\MealPlanAssignment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MealPlanAssignment */
class MealPlanAssignmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'meal_plan_id' => $this->meal_plan_id,
            'player_id' => $this->player_id,
            'player_name' => $this->relationLoaded('player') ? $this->player?->user?->name : null,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'active' => $this->active,
            'plan' => $this->whenLoaded('plan', fn () => $this->plan ? (new MealPlanResource($this->plan))->resolve($request) : null),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
