<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Never exposes storage paths: only short-lived signed URLs (private media). */
class ProgressPhotoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $media = $this->relationLoaded('media') ? $this->media : null;

        return [
            'id' => $this->id,
            'player_id' => $this->player_id,
            'pose' => $this->pose,
            'custom_label' => $this->custom_label,
            'taken_on' => $this->taken_on?->toDateString(),
            'weight_kg' => $this->weight_kg,
            'notes' => $this->notes,
            'visibility' => $this->visibility,
            'url' => $media?->url(),
            'thumbnail_url' => $media?->url(true),
            'url_expires_at' => $media ? now()->addMinutes(30)->toIso8601String() : null,
            'width' => $media?->width,
            'height' => $media?->height,
            'uploaded_by' => $this->uploaded_by,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
