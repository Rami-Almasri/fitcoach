<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Coach (user relation must be loaded) */
class CoachResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->user;

        return [
            'id' => $this->id,
            'gym_id' => $this->gym_id,
            'user_id' => $this->user_id,
            'slug' => $this->slug,
            'name' => $user?->name,
            'first_name' => $user?->first_name,
            'last_name' => $user?->last_name,
            'email' => $user?->email,
            'phone' => $user?->phone,
            'avatar_url' => $user?->avatar_url,
            'user_status' => $user?->status,
            'status' => $this->status,
            'specialization' => $this->specialization,
            'years_experience' => $this->years_experience,
            'hire_date' => $this->hire_date?->toDateString(),
            'is_public' => (bool) $this->is_public,
            'accepts_new_clients' => (bool) $this->accepts_new_clients,
            'max_clients' => $this->max_clients,
            'players_count' => $this->whenCounted('players'),
            'active_players_count' => $this->when(isset($this->active_players_count), fn () => (int) $this->active_players_count),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
