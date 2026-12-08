<?php

namespace App\Http\Resources\Nutrition;

use App\Models\NutritionTarget;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin NutritionTarget */
class NutritionTargetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'player_id' => $this->player_id,
            'calories' => $this->calories,
            'protein_g' => $this->protein_g,
            'carbs_g' => $this->carbs_g,
            'fat_g' => $this->fat_g,
            'water_ml' => $this->water_ml,
            'effective_from' => $this->effective_from?->toDateString(),
            'notes' => $this->notes,
            'set_by' => $this->relationLoaded('setter') && $this->setter ? ['id' => $this->setter->id, 'name' => $this->setter->name] : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
