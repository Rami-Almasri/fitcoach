<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User (set `role_list` attribute = [{id,name}], eager load coach/player) */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'gym_id' => $this->gym_id,
            'name' => $this->name,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'email' => $this->email,
            'phone' => $this->phone,
            'avatar_url' => $this->avatar_url,
            'status' => $this->status,
            'is_super_admin' => (bool) $this->is_super_admin,
            'email_verified' => $this->email_verified_at !== null,
            'roles' => $this->role_list ?? [],
            'coach_id' => $this->relationLoaded('coach') ? $this->coach?->id : null,
            'player_id' => $this->relationLoaded('player') ? $this->player?->id : null,
            'locale' => $this->locale,
            'timezone' => $this->timezone,
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
