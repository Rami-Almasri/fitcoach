<?php

namespace App\Http\Resources\Gamification;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PointRule */
class PointRuleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'event_key' => $this->event_key,
            'name' => $this->name,
            'points' => $this->points,
            'xp' => $this->xp,
            'daily_cap' => $this->daily_cap,
            'is_active' => $this->is_active,
            'is_global' => $this->gym_id === null,
            'editable' => $request->user() ? $this->isEditableBy($request->user()) : false,
            'translations' => ['name' => $this->getTranslations('name')],
        ];
    }
}
