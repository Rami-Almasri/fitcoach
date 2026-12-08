<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Admin blog post representation. */
class BlogPostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $full = $request->route('post') !== null || $request->isMethod('POST') || $request->isMethod('PUT') || $request->isMethod('PATCH');

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'excerpt' => $this->excerpt,
            'status' => $this->status,
            'effective_status' => $this->effectiveStatus(),
            'published_at' => $this->published_at?->toIso8601String(),
            'reading_minutes' => $this->reading_minutes,
            'views_count' => $this->views_count,
            'cover_media_id' => $this->cover_media_id,
            'cover_url' => $this->relationLoaded('cover') ? $this->cover?->url() : null,
            'author' => $this->relationLoaded('author') && $this->author ? ['id' => $this->author->id, 'name' => $this->author->name] : null,
            'category' => $this->relationLoaded('category') && $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'tags' => $this->relationLoaded('tags') ? $this->tags->map(fn ($t) => ['id' => $t->id, 'name' => $t->name])->values() : [],
            'content' => $this->when($full, fn () => $this->content),
            'seo' => $this->when($full, fn () => $this->seo ?? (object) []),
            'translations' => $this->when($full, fn () => [
                'title' => $this->getTranslations('title'),
                'excerpt' => $this->getTranslations('excerpt'),
                'content' => $this->getTranslations('content'),
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
