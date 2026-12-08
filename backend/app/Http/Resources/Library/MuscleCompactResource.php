<?php

namespace App\Http\Resources\Library;

use App\Http\Resources\Library\Concerns\LibraryResourceHelpers;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Compact muscle: {id, name, slug, color, model_identifier} (+ role/activation when loaded through exercise_muscle).
 *
 * @mixin \App\Models\MuscleGroup
 */
class MuscleCompactResource extends JsonResource
{
    use LibraryResourceHelpers;

    public function toArray(Request $request): array
    {
        $data = [
            'id' => $this->id,
            'name' => $this->tr('name'),
            'slug' => $this->slug,
            'color' => $this->color,
            'model_identifier' => $this->model_identifier,
            'parent_id' => $this->parent_id,
        ];
        if ($this->pivot && isset($this->pivot->role)) {
            $data['role'] = $this->pivot->role;
            $data['activation'] = $this->pivot->activation !== null ? (int) $this->pivot->activation : null;
        }

        return $data;
    }
}
