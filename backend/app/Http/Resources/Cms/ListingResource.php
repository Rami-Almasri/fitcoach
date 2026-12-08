<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Coach/admin marketplace listing representation. */
class ListingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'coach_id' => $this->coach_id,
            'coach' => $this->relationLoaded('coach') && $this->coach ? ['id' => $this->coach->id, 'name' => $this->coach->user?->name] : null,
            'program_id' => $this->program_id,
            'title' => $this->title,
            'description' => $this->description,
            'target_audience' => $this->target_audience,
            'cover_media_id' => $this->cover_media_id,
            'cover_url' => $this->relationLoaded('cover') ? $this->cover?->url() : null,
            'price' => (string) $this->price,
            'currency' => $this->currency,
            'duration_weeks' => $this->duration_weeks,
            'difficulty' => $this->difficulty,
            'included_features' => $this->included_features ?? (object) [],
            'status' => $this->status,
            'rejection_reason' => $this->rejection_reason,
            'moderated_at' => $this->moderated_at?->toIso8601String(),
            'published_at' => $this->published_at?->toIso8601String(),
            'sales_count' => $this->sales_count,
            'rating_avg' => round((float) $this->rating_avg, 2),
            'rating_count' => $this->rating_count,
            'translations' => [
                'title' => $this->getTranslations('title'),
                'description' => $this->getTranslations('description'),
                'target_audience' => $this->getTranslations('target_audience'),
            ],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
