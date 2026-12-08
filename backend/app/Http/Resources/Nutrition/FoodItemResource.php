<?php

namespace App\Http\Resources\Nutrition;

use App\Models\FoodItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin FoodItem */
class FoodItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'brand' => $this->brand,
            'category' => $this->relationLoaded('category') && $this->category
                ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'category_id' => $this->category_id,
            'serving_size' => $this->serving_size,
            'serving_unit' => $this->relationLoaded('servingUnit') && $this->servingUnit
                ? ServingUnitResource::make($this->servingUnit)->resolve($request) : null,
            'serving_unit_id' => $this->serving_unit_id,
            'calories' => $this->calories,
            'protein_g' => $this->protein_g,
            'carbs_g' => $this->carbs_g,
            'fat_g' => $this->fat_g,
            'fiber_g' => $this->fiber_g,
            'sugar_g' => $this->sugar_g,
            'sodium_mg' => $this->sodium_mg,
            'barcode' => $this->barcode,
            'is_active' => $this->is_active,
            'scope' => $this->gym_id === null ? 'platform' : 'gym',
            'editable' => $user ? $this->isEditableBy($user) : false,
            'translations' => $this->when($request->is('api/v1/admin/*'), fn () => ['name' => $this->getTranslations('name')]),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
