<?php

namespace App\Http\Resources\Gamification;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Badge */
class BadgeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $admin = $request->is('api/v1/admin/*');

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'icon' => $this->icon,
            'color' => $this->color,
            'tier' => $this->tier,
            'points_reward' => $this->points_reward,
            'is_secret' => $this->is_secret,
            $this->mergeWhen($admin, fn () => [
                'criteria' => $this->criteria,
                'is_active' => $this->is_active,
                'sort_order' => $this->sort_order,
                'is_global' => $this->gym_id === null,
                'editable' => $request->user() ? $this->isEditableBy($request->user()) : false,
                'awarded_count' => $this->whenCounted('awards'),
                'translations' => ['name' => $this->getTranslations('name'), 'description' => $this->getTranslations('description')],
            ]),
        ];
    }
}
