<?php

namespace App\Http\Resources\Gamification;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Level */
class LevelResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'name' => $this->name,
            'min_xp' => $this->min_xp,
            'icon' => $this->icon,
            'color' => $this->color,
            'is_global' => $this->gym_id === null,
            'editable' => $request->user() ? $this->isEditableBy($request->user()) : false,
            'translations' => ['name' => $this->getTranslations('name')],
        ];
    }
}
