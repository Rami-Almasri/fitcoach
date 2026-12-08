<?php

namespace App\Http\Resources\Nutrition;

use App\Models\ServingUnit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ServingUnit */
class ServingUnitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'grams_equivalent' => $this->grams_equivalent,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'scope' => $this->gym_id === null ? 'platform' : 'gym',
            'editable' => $user ? $this->isEditableBy($user) : false,
            'translations' => $this->when($request->is('api/v1/admin/*'), fn () => ['name' => $this->getTranslations('name')]),
        ];
    }
}
