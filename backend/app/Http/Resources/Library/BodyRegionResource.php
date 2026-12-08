<?php

namespace App\Http\Resources\Library;

use App\Http\Resources\Library\Concerns\LibraryResourceHelpers;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\BodyRegion */
class BodyRegionResource extends JsonResource
{
    use LibraryResourceHelpers;

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->tr('name'),
            'view' => $this->view,
            'side' => $this->side,
            'svg_id' => $this->svg_id,
            'model_identifier' => $this->model_identifier,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'muscles' => $this->whenLoaded('muscles', fn () => $this->muscles->map(fn ($m) => [
                'id' => $m->id,
                'name' => $m->getTranslation('name', app()->getLocale()) ?: null,
                'slug' => $m->slug,
                'color' => $m->color,
                'model_identifier' => $m->model_identifier,
            ])->values()->all()),
            ...$this->libraryFlags($request),
            ...$this->translationsFor($request, ['name']),
        ];
    }
}
