<?php

namespace App\Http\Resources\Library;

use App\Http\Resources\Library\Concerns\LibraryResourceHelpers;
use App\Rules\VideoUrl;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ExerciseMedia */
class ExerciseMediaResource extends JsonResource
{
    use LibraryResourceHelpers;

    public function toArray(Request $request): array
    {
        $upload = $this->media_id !== null && $this->relationLoaded('media') && $this->media;

        return [
            'id' => $this->id,
            'type' => $this->type,
            'provider' => $this->provider,
            'url' => $this->external_url ?: ($upload ? $this->media->url() : null),
            'embed_url' => $this->external_url ? VideoUrl::embedUrl($this->external_url) : null,
            'thumbnail_url' => $upload ? $this->media->url(true) : null,
            'mime_type' => $upload ? $this->media->mime_type : null,
            'caption' => $this->tr('caption'),
            'language' => $this->language,
            'duration_seconds' => $this->duration_seconds,
            'is_primary' => $this->is_primary,
            'sort_order' => $this->sort_order,
            'status' => $this->when(! $this->isPublic($request), $this->status),
            ...$this->translationsFor($request, ['caption']),
        ];
    }
}
