<?php

namespace App\Http\Resources\Library;

use App\Http\Resources\Library\Concerns\LibraryResourceHelpers;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\MuscleGroup */
class MuscleGroupResource extends JsonResource
{
    use LibraryResourceHelpers;

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->tr('name'),
            'description' => $this->tr('description'),
            'parent_id' => $this->parent_id,
            'region' => $this->region,
            'body_side' => $this->body_side,
            'color' => $this->color,
            'model_identifier' => $this->model_identifier,
            'recovery_hours' => $this->recovery_hours,
            'anatomy_image_url' => $this->anatomy_image_url,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'parent' => $this->whenLoaded('parent', fn () => $this->parent ? MuscleCompactResource::make($this->parent)->resolve($request) : null),
            'children' => $this->whenLoaded('children', fn () => static::collection($this->children)->resolve($request)),
            'body_regions' => $this->whenLoaded('bodyRegions', fn () => $this->bodyRegions->map(fn ($r) => [
                'id' => $r->id, 'slug' => $r->slug, 'view' => $r->view, 'side' => $r->side, 'svg_id' => $r->svg_id,
            ])->values()),
            'exercise_count' => $this->when(isset($this->exercise_count), fn () => (int) $this->exercise_count),
            ...$this->libraryFlags($request),
            'deleted_at' => $this->when(! $this->isPublic($request) && $this->deleted_at, fn () => $this->deleted_at?->toIso8601String()),
            ...$this->translationsFor($request, ['name', 'description']),
        ];
    }
}
