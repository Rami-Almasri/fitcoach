<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Shared lookup rows (ExperienceLevel, TrainingGoal). */
class LookupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return array_merge([
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'is_active' => (bool) $this->is_active,
            'sort_order' => (int) $this->sort_order,
            'is_global' => $this->gym_id === null,
            'gym_id' => $this->gym_id,
            'is_editable' => $user ? $this->isEditableBy($user) : false,
        ], array_filter([
            'rank' => $this->resource->getAttribute('rank'),
            'icon' => $this->resource->getAttribute('icon'),
            'color' => $this->resource->getAttribute('color'),
        ], fn ($v) => $v !== null), [
            'translations' => [
                'name' => (object) $this->getTranslations('name'),
                'description' => (object) $this->getTranslations('description'),
            ],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ]);
    }
}
