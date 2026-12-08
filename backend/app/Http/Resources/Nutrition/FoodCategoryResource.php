<?php

namespace App\Http\Resources\Nutrition;

use App\Models\FoodCategory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin FoodCategory */
class FoodCategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'icon' => $this->icon,
            'color' => $this->color,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'foods_count' => $this->whenCounted('foods'),
            'scope' => $this->gym_id === null ? 'platform' : 'gym',
            'editable' => $user ? $this->isEditableBy($user) : false,
            'translations' => $this->when($request->is('api/v1/admin/*'), fn () => ['name' => $this->getTranslations('name')]),
        ];
    }
}
