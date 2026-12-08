<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $staff = ! $request->is('api/v1/player/*');

        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'allowed_transitions' => array_map(fn ($s) => $s->value, $this->status->allowedTransitions()),
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'duration_minutes' => $this->starts_at && $this->ends_at ? (int) $this->starts_at->diffInMinutes($this->ends_at) : null,
            'location' => $this->location,
            'notes' => $this->notes,
            'cancelled_reason' => $this->cancelled_reason,
            'coach' => $this->whenLoaded('coach', fn () => $this->coach ? [
                'id' => $this->coach->id, 'name' => $this->coach->relationLoaded('user') ? $this->coach->user?->name : null,
            ] : null),
            'player' => $this->whenLoaded('player', fn () => $this->player ? [
                'id' => $this->player->id, 'name' => $this->player->relationLoaded('user') ? $this->player->user?->name : null,
                'avatar_url' => $this->player->relationLoaded('user') ? $this->player->user?->avatar_url : null,
            ] : null),
            'type' => $this->whenLoaded('type', fn () => $this->type ? [
                'id' => $this->type->id, 'name' => $this->type->name, 'color' => $this->type->color, 'duration_minutes' => $this->type->duration_minutes,
            ] : null),
            'created_by' => $this->when($staff, $this->created_by),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
