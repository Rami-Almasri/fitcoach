<?php

namespace App\Http\Resources\Training;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/** Compact exercise representation used inside training payloads. */
class ExerciseBriefResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $e = $this->resource;

        return [
            'id' => $e->id,
            'name' => $e->name,
            'slug' => $e->slug,
            'tracking_type' => $e->tracking_type,
            'tracks_weight' => $e->tracksWeight(),
            'allow_substitution' => (bool) $e->allow_substitution,
            'thumbnail_url' => $e->thumbnail_url,
            'video_url' => $e->video_url,
            'instructions_summary' => $e->instructions ? Str::limit(trim(strip_tags((string) $e->instructions)), 240) : null,
            'primary_muscles' => $this->when($e->relationLoaded('primaryMuscles'), fn () => $e->primaryMuscles
                ->map(fn ($m) => ['id' => $m->id, 'name' => $m->name, 'slug' => $m->slug])->values()->all()),
        ];
    }
}
