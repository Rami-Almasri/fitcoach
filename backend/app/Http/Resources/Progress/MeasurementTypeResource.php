<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MeasurementTypeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'unit_kind' => $this->unit_kind,
            'default_unit' => $this->default_unit,
            'canonical_unit' => $this->canonicalUnit(),
            'display_unit' => app(\App\Services\Progress\UnitConverter::class)->displayUnit($this->resource),
            'sort_order' => $this->sort_order,
            'is_active' => $this->is_active,
            'is_global' => $this->gym_id === null,
            'can_edit' => $user ? $this->isEditableBy($user) : false,
            'translations' => $this->when($request->boolean('with_translations') || $request->is('api/v1/admin/*'), fn () => [
                'name' => $this->getTranslations('name'),
            ]),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
