<?php

namespace App\Http\Resources\Nutrition;

use App\Models\NutritionLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin NutritionLog */
class NutritionLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'log_date' => $this->log_date?->toDateString(),
            'meal_slot' => $this->meal_slot,
            'food_item_id' => $this->food_item_id,
            'name' => $this->food_item_id && $this->relationLoaded('food') && $this->food ? $this->food->name : $this->custom_name,
            'custom_name' => $this->custom_name,
            'brand' => $this->relationLoaded('food') ? $this->food?->brand : null,
            'quantity' => $this->quantity,
            'serving_unit_id' => $this->serving_unit_id,
            'serving_unit' => $this->relationLoaded('servingUnit') && $this->servingUnit
                ? ['id' => $this->servingUnit->id, 'code' => $this->servingUnit->code, 'name' => $this->servingUnit->name] : null,
            'calories' => $this->calories,
            'protein_g' => $this->protein_g,
            'carbs_g' => $this->carbs_g,
            'fat_g' => $this->fat_g,
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
