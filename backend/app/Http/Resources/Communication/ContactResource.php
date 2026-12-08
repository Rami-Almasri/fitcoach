<?php

namespace App\Http\Resources\Communication;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class ContactResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'avatar_url' => $this->avatar_url,
            'kind' => $this->relationLoaded('coach') && $this->coach ? 'coach' : ($this->relationLoaded('player') && $this->player ? 'player' : 'staff'),
        ];
    }
}
