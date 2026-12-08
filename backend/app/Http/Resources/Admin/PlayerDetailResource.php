<?php

namespace App\Http\Resources\Admin;

use App\Services\Admin\CustomFieldService;
use Illuminate\Http\Request;

/** @mixin \App\Models\Player (also eager load: goals.trainingGoal) */
class PlayerDetailResource extends PlayerResource
{
    public function toArray(Request $request): array
    {
        return array_merge(parent::toArray($request), [
            'notes' => $this->notes,
            'emergency_contact' => [
                'name' => $this->emergency_contact_name,
                'phone' => $this->emergency_contact_phone,
            ],
            'preferences' => $this->preferences ?? (object) [],
            'profile_visibility' => $this->profile_visibility,
            'onboarded_at' => $this->onboarded_at?->toIso8601String(),
            'consented_at' => $this->consented_at?->toIso8601String(),
            'locale' => $this->user?->locale,
            'timezone' => $this->user?->timezone,
            'email_verified' => $this->user?->email_verified_at !== null,
            'last_login_at' => $this->user?->last_login_at?->toIso8601String(),
            'goals' => $this->relationLoaded('goals') ? PlayerGoalResource::collection($this->goals)->resolve($request) : [],
            'custom_fields' => (object) app(CustomFieldService::class)->valuesFor($this->resource),
        ]);
    }
}
