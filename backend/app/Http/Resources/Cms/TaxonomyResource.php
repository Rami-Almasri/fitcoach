<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** FAQ categories, blog categories and blog tags. */
class TaxonomyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $translatable = $this->resource->translatable ?? [];

        return array_filter([
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => in_array('description', $translatable, true) ? $this->description : null,
            'order' => $this->order ?? null,
            'items_count' => $this->faqs_count ?? $this->posts_count ?? null,
            'translations' => collect($translatable)->mapWithKeys(fn ($f) => [$f => $this->getTranslations($f)])->all(),
        ], fn ($v) => $v !== null);
    }
}
