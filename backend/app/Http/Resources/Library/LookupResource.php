<?php

namespace App\Http\Resources\Library;

use App\Http\Resources\Library\Concerns\LibraryResourceHelpers;
use App\Models\Equipment;
use App\Models\ExerciseCategory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Equipment, exercise categories and movement patterns (same shape + type-specific extras). */
class LookupResource extends JsonResource
{
    use LibraryResourceHelpers;

    public function toArray(Request $request): array
    {
        $data = [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->tr('name'),
            'description' => $this->tr('description'),
        ];

        if ($this->resource instanceof Equipment) {
            $data['image_url'] = $this->image_url;
            $data['weight_applicable'] = $this->weight_applicable;
        }
        if ($this->resource instanceof ExerciseCategory) {
            $data['icon'] = $this->icon;
            $data['color'] = $this->color;
        }

        return $data + [
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            ...$this->libraryFlags($request),
            'deleted_at' => $this->when(! $this->isPublic($request) && $this->deleted_at, fn () => $this->deleted_at?->toIso8601String()),
            ...$this->translationsFor($request, ['name', 'description']),
        ];
    }
}
