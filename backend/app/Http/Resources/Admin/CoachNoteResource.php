<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\CoachNote (eager load: author) */
class CoachNoteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $author = $this->relationLoaded('author') ? $this->author : null;
        $user = $request->user();

        return [
            'id' => $this->id,
            'player_id' => $this->player_id,
            'body' => $this->body,
            'is_pinned' => (bool) $this->is_pinned,
            'notable_type' => $this->notable_type,
            'notable_id' => $this->notable_id,
            'author' => $author ? ['id' => $author->id, 'name' => $author->name, 'avatar_url' => $author->avatar_url] : null,
            'can_edit' => $user && ($user->is_super_admin || $this->author_id === $user->id || $user->can('players.view_all')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
