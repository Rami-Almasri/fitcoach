<?php

namespace App\Http\Resources\Communication;

use App\Models\Announcement;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Announcement */
class AnnouncementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'body' => $this->body,
            'audience' => $this->audience,
            'role_id' => $this->role_id,
            'role_name' => $this->relationLoaded('role') ? $this->role?->name : null,
            'user_ids' => $this->user_ids ?? [],
            'status' => $this->status,
            'scheduled_at' => $this->scheduled_at?->toIso8601String(),
            'sent_at' => $this->sent_at?->toIso8601String(),
            'recipients_count' => $this->recipients_count,
            'author' => $this->relationLoaded('author') && $this->author ? ['id' => $this->author->id, 'name' => $this->author->name] : null,
            'editable' => $this->isEditable(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
