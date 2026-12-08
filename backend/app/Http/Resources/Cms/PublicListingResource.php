<?php

namespace App\Http\Resources\Cms;

use App\Models\MarketplaceListing;
use App\Services\Cms\SeoService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public marketplace program card / detail. ->detailed($reviews) adds description, features, reviews and seo.
 *
 * @property MarketplaceListing $resource
 */
class PublicListingResource extends JsonResource
{
    private bool $detailed = false;

    private array $reviews = [];

    public function detailed(array $reviews = []): static
    {
        $this->detailed = true;
        $this->reviews = $reviews;

        return $this;
    }

    public function toArray(Request $request): array
    {
        /** @var MarketplaceListing $l */
        $l = $this->resource;
        $gym = tenant()->gym();
        $seo = app(SeoService::class);
        $url = $gym ? $seo->url($gym, 'program', $l->slug) : null;
        $cover = $l->relationLoaded('cover') ? $l->cover?->url() : null;
        $coach = $l->relationLoaded('coach') ? $l->coach : null;

        $data = [
            'id' => $l->id,
            'slug' => $l->slug,
            'title' => $l->title,
            'summary' => $l->description ? \Illuminate\Support\Str::limit(strip_tags((string) $l->description), 180) : null,
            'cover_url' => $cover,
            'price' => (string) $l->price,
            'currency' => $l->currency,
            'is_free' => (float) $l->price <= 0,
            'duration_weeks' => $l->duration_weeks,
            'difficulty' => $l->difficulty,
            'rating_avg' => round((float) $l->rating_avg, 2),
            'rating_count' => (int) $l->rating_count,
            'sales_count' => (int) $l->sales_count,
            'published_at' => $l->published_at?->toIso8601String(),
            'coach' => $coach ? [
                'id' => $coach->id,
                'slug' => $coach->slug,
                'name' => $coach->user?->name,
                'photo_url' => $coach->user?->avatar_url,
                'specialization' => $coach->specialization,
            ] : null,
            'url' => $url,
        ];

        if (! $this->detailed) {
            return $data;
        }

        return $data + [
            'description' => $l->description,
            'target_audience' => $l->target_audience,
            'included_features' => $l->localizedFeatures(),
            'reviews' => $this->reviews,
            'seo' => $gym ? $seo->build($gym, [
                'title' => $l->title,
                'description' => $l->description,
                'canonical' => $url,
                'image' => $cover,
                'type' => 'product',
                'schema' => $seo->productSchema($l, $gym, $url, $cover),
            ]) : null,
        ];
    }
}
