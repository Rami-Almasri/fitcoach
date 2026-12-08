<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Role (set `users_count` attribute; eager load permissions for detail) */
class RoleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'gym_id' => $this->gym_id,
            'is_template' => $this->gym_id === null,
            'is_locked' => (bool) $this->is_locked,
            'sort_order' => (int) $this->sort_order,
            'users_count' => (int) ($this->users_count ?? 0),
            'permissions_count' => $this->relationLoaded('permissions') ? $this->permissions->count() : $this->whenCounted('permissions'),
            'permissions' => $this->whenLoaded('permissions', fn () => $this->permissions->pluck('name')->sort()->values()->all()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
