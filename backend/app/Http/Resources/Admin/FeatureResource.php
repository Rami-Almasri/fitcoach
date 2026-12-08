<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Feature */
class FeatureResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'key' => $this->key,
            'name' => $this->name,
            'description' => $this->description,
            'group' => $this->group,
            'default_enabled' => (bool) $this->default_enabled,
            'is_active' => (bool) $this->is_active,
            'sort_order' => (int) $this->sort_order,
            'translations' => [
                'name' => (object) $this->getTranslations('name'),
                'description' => (object) $this->getTranslations('description'),
            ],
        ];
    }
}
