<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Gym */
class GymResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'email' => $this->email,
            'phone' => $this->phone,
            'city' => $this->city,
            'country' => $this->country,
            'status' => $this->status,
            'logo_url' => $this->fileUrl($this->logo_path),
            'timezone' => $this->timezone,
            'currency' => $this->currency,
            'locale' => $this->locale,
            'coaches_count' => $this->whenCounted('coaches'),
            'players_count' => $this->whenCounted('players'),
            'active_players_count' => $this->when(isset($this->active_players_count), fn () => (int) $this->active_players_count),
            'trial_ends_at' => $this->trial_ends_at?->toIso8601String(),
            'suspended_at' => $this->suspended_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
