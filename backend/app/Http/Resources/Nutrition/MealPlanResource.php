<?php

namespace App\Http\Resources\Nutrition;

use App\Models\MealPlan;
use App\Services\Nutrition\NutritionCalculator;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Nested plan → meals → items with computed macros. @mixin MealPlan */
class MealPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'goal' => $this->goal,
            'is_template' => $this->is_template,
            'status' => $this->status,
            'totals' => [
                'calories' => $this->total_calories,
                'protein_g' => $this->total_protein_g,
                'carbs_g' => $this->total_carbs_g,
                'fat_g' => $this->total_fat_g,
            ],
            'creator' => $this->relationLoaded('creator') && $this->creator ? ['id' => $this->creator->id, 'name' => $this->creator->name] : null,
            'editable' => $user ? $this->resource->isEditableBy($user) : false,
            'meals_count' => $this->whenCounted('meals'),
            'assignments_count' => $this->whenCounted('assignments'),
            'meals' => $this->whenLoaded('meals', fn () => $this->meals->map(fn ($meal) => [
                'id' => $meal->id,
                'name' => $meal->name,
                'time_of_day' => $meal->time_of_day ? substr($meal->time_of_day, 0, 5) : null,
                'order' => $meal->order,
                'notes' => $meal->notes,
                'totals' => NutritionCalculator::sum($meal->items),
                'items' => $meal->items->map(fn ($item) => [
                    'id' => $item->id,
                    'food_item_id' => $item->food_item_id,
                    'food' => $item->food ? [
                        'id' => $item->food->id,
                        'name' => $item->food->name,
                        'brand' => $item->food->brand,
                        'serving_size' => $item->food->serving_size,
                        'serving_unit' => $item->food->servingUnit?->code,
                    ] : null,
                    'quantity' => $item->quantity,
                    'serving_unit_id' => $item->serving_unit_id,
                    'serving_unit' => $item->servingUnit ? ['id' => $item->servingUnit->id, 'code' => $item->servingUnit->code, 'name' => $item->servingUnit->name] : null,
                    'notes' => $item->notes,
                    'order' => $item->order,
                    'calories' => $item->calories,
                    'protein_g' => $item->protein_g,
                    'carbs_g' => $item->carbs_g,
                    'fat_g' => $item->fat_g,
                ])->values(),
            ])->values()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
