<?php

namespace App\Http\Resources\Cms;

use App\Models\BlogPost;
use App\Services\Cms\SeoService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public blog post card / detail (->detailed($related) adds markdown content, related posts and seo).
 *
 * @property BlogPost $resource
 */
class PublicBlogPostResource extends JsonResource
{
    private bool $detailed = false;

    private array $related = [];

    public function detailed(array $related = []): static
    {
        $this->detailed = true;
        $this->related = $related;

        return $this;
    }

    public function toArray(Request $request): array
    {
        /** @var BlogPost $p */
        $p = $this->resource;
        $gym = tenant()->gym();
        $seo = app(SeoService::class);
        $url = $gym ? $seo->url($gym, 'post', $p->slug) : null;
        $cover = $p->relationLoaded('cover') ? $p->cover?->url() : null;

        $data = [
            'id' => $p->id,
            'slug' => $p->slug,
            'title' => $p->title,
            'excerpt' => $p->excerpt,
            'cover_url' => $cover,
            'reading_minutes' => $p->reading_minutes,
            'views_count' => $p->views_count,
            'published_at' => $p->published_at?->toIso8601String(),
            'author' => $p->relationLoaded('author') && $p->author ? ['name' => $p->author->name, 'avatar_url' => $p->author->avatar_url] : null,
            'category' => $p->relationLoaded('category') && $p->category ? ['id' => $p->category->id, 'slug' => $p->category->slug, 'name' => $p->category->name] : null,
            'tags' => $p->relationLoaded('tags') ? $p->tags->map(fn ($t) => ['id' => $t->id, 'slug' => $t->slug, 'name' => $t->name])->values()->all() : [],
            'url' => $url,
        ];

        if (! $this->detailed) {
            return $data;
        }

        return $data + [
            'content' => $p->content,
            'content_format' => 'markdown',
            'related' => $this->related,
            'seo' => $gym ? $seo->build($gym, [
                'seo' => $p->seo,
                'title' => $p->title,
                'description' => $p->excerpt,
                'canonical' => $url,
                'image' => $cover,
                'type' => 'article',
                'schema' => $seo->articleSchema($p, $gym, $url, $cover),
            ]) : null,
        ];
    }
}
