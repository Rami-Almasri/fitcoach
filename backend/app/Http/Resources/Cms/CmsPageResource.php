<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Admin page representation (raw translations + sections with raw data). */
class CmsPageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'type' => $this->type,
            'template' => $this->template,
            'status' => $this->status,
            'is_live' => $this->isLive(),
            'published_at' => $this->published_at?->toIso8601String(),
            'seo' => $this->seo ?? (object) [],
            'show_in_nav' => $this->show_in_nav,
            'nav_location' => $this->nav_location,
            'nav_order' => $this->nav_order,
            'sections_count' => $this->whenCounted('sections'),
            'sections' => $this->whenLoaded('sections', fn () => $this->sections->map(fn ($s) => [
                'id' => $s->id,
                'type' => $s->type,
                'order' => $s->order,
                'is_visible' => $s->is_visible,
                'data' => $s->data ?? (object) [],
            ])->values()),
            'translations' => ['title' => $this->getTranslations('title')],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
