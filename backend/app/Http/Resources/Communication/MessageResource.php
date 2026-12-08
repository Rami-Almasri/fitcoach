<?php

namespace App\Http\Resources\Communication;

use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Body is plain text — clients must render it as text (never as HTML).
 * Deleted messages keep their place in the timeline with body = null and is_deleted = true.
 * Attachment URLs are short-lived signed URLs (private media).
 *
 * @mixin Message
 */
class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $deleted = $this->deleted_at !== null;

        return [
            'id' => $this->id,
            'conversation_id' => $this->conversation_id,
            'sender' => $this->sender ? [
                'id' => $this->sender->id,
                'name' => $this->sender->name,
                'avatar_url' => $this->sender->avatar_url,
            ] : null,
            'type' => $this->type,
            'body' => $deleted ? null : $this->body,
            'is_mine' => $this->sender_id !== null && $this->sender_id === $request->user()?->id,
            'is_deleted' => $deleted,
            'edited_at' => $this->edited_at?->toIso8601String(),
            'attachments' => $deleted || ! $this->relationLoaded('attachments') ? [] : $this->attachments
                ->filter(fn ($a) => $a->media !== null)
                ->map(fn ($a) => [
                    'id' => $a->id,
                    'media_id' => $a->media_id,
                    'kind' => $a->media->kind,
                    'mime_type' => $a->media->mime_type,
                    'original_name' => $a->media->original_name,
                    'size' => $a->media->size,
                    'width' => $a->media->width,
                    'height' => $a->media->height,
                    'url' => $a->media->url(),
                    'thumbnail_url' => $a->media->kind === 'image' ? $a->media->url(true) : null,
                ])->values()->all(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
