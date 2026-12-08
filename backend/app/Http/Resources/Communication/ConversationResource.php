<?php

namespace App\Http\Resources\Communication;

use App\Models\Conversation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/**
 * Expects: activeParticipants.user, lastMessage.sender loaded; optional selected columns
 * unread_count, my_muted, my_role (added by the conversation list query).
 *
 * @mixin Conversation
 */
class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $meId = $request->user()?->id;
        $participants = $this->relationLoaded('activeParticipants') ? $this->activeParticipants : collect();
        $others = $participants->where('user_id', '!=', $meId);
        $mine = $participants->firstWhere('user_id', $meId);
        $last = $this->relationLoaded('lastMessage') ? $this->lastMessage : null;

        return [
            'id' => $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'display_title' => $this->title ?: $others->map(fn ($p) => $p->user?->name)->filter()->implode(', '),
            'created_by' => $this->created_by,
            'last_message_at' => $this->last_message_at?->toIso8601String(),
            'unread_count' => (int) ($this->getAttribute('unread_count') ?? 0),
            'muted' => (bool) ($this->getAttribute('my_muted') ?? $mine?->muted ?? false),
            'is_admin' => ($this->getAttribute('my_role') ?? $mine?->role) === 'admin',
            'participants' => $participants->map(fn ($p) => [
                'user_id' => $p->user_id,
                'name' => $p->user?->name,
                'avatar_url' => $p->user?->avatar_url,
                'role' => $p->role,
                'is_me' => $p->user_id === $meId,
                'last_read_message_id' => $p->last_read_message_id,
                'last_read_at' => $p->last_read_at?->toIso8601String(),
            ])->values()->all(),
            'last_message' => $last ? [
                'id' => $last->id,
                'sender_id' => $last->sender_id,
                'sender_name' => $last->sender?->name,
                'type' => $last->type,
                'preview' => $last->body !== null ? Str::limit($last->body, 120) : null,
                'created_at' => $last->created_at?->toIso8601String(),
            ] : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
