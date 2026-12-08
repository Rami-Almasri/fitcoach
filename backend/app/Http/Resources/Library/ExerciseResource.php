<?php

namespace App\Http\Resources\Library;

use App\Http\Resources\Library\Concerns\LibraryResourceHelpers;
use App\Rules\VideoUrl;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Exercise list item. Expects muscles, equipment, categories, movementPattern eager loaded.
 * When the request carries `library.target_muscles` (body-map / muscle exercise lists) a `target` key reports
 * how the exercise hits those muscles: {role, activation}.
 *
 * @mixin \App\Models\Exercise
 */
class ExerciseResource extends JsonResource
{
    use LibraryResourceHelpers;

    public function toArray(Request $request): array
    {
        $public = $this->isPublic($request);

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->tr('name'),
            'description' => $this->tr('description'),
            'difficulty' => $this->difficulty,
            'tracking_type' => $this->tracking_type,
            'tracks_weight' => $this->tracksWeight(),
            'mechanic' => $this->mechanic,
            'laterality' => $this->laterality,
            'force' => $this->force,
            'allow_substitution' => $this->allow_substitution,
            'thumbnail_url' => $this->thumbnail_url,
            'video_url' => $this->video_url,
            'video_provider' => VideoUrl::provider($this->video_url),
            'status' => $this->when(! $public, $this->status),
            'usage_count' => $this->when(! $public, (int) $this->usage_count),
            'movement_pattern' => $this->whenLoaded('movementPattern', fn () => $this->movementPattern ? [
                'id' => $this->movementPattern->id,
                'slug' => $this->movementPattern->slug,
                'name' => $this->movementPattern->getTranslation('name', app()->getLocale()) ?: null,
            ] : null),
            'primary_muscles' => $this->whenLoaded('muscles', fn () => $this->musclesByRole($request, 'primary')),
            'secondary_muscles' => $this->whenLoaded('muscles', fn () => $this->musclesByRole($request, 'secondary')),
            'equipment' => $this->whenLoaded('equipment', fn () => $this->equipment->map(fn ($e) => [
                'id' => $e->id,
                'slug' => $e->slug,
                'name' => $e->getTranslation('name', app()->getLocale()) ?: null,
                'is_optional' => (bool) $e->pivot?->is_optional,
            ])->values()->all()),
            'categories' => $this->whenLoaded('categories', fn () => $this->categories->map(fn ($c) => [
                'id' => $c->id,
                'slug' => $c->slug,
                'name' => $c->getTranslation('name', app()->getLocale()) ?: null,
                'color' => $c->color,
            ])->values()->all()),
            'target' => $this->when($request->attributes->has('library.target_muscles') && $this->relationLoaded('muscles'), fn () => $this->target($request)),
            ...$this->libraryFlags($request),
            'created_at' => $this->when(! $public, fn () => $this->created_at?->toIso8601String()),
            'deleted_at' => $this->when(! $public && $this->deleted_at, fn () => $this->deleted_at?->toIso8601String()),
        ];
    }

    protected function musclesByRole(Request $request, string $role): array
    {
        return $this->muscles
            ->filter(fn ($m) => $m->pivot->role === $role)
            ->sortByDesc(fn ($m) => (int) $m->pivot->activation)
            ->map(fn ($m) => MuscleCompactResource::make($m)->resolve($request))
            ->values()->all();
    }

    /** Strongest involvement among the targeted muscles: primary > secondary > stabilizer, then activation. */
    protected function target(Request $request): ?array
    {
        $ids = (array) $request->attributes->get('library.target_muscles');
        $rank = ['primary' => 3, 'secondary' => 2, 'stabilizer' => 1];
        $best = $this->muscles
            ->filter(fn ($m) => in_array($m->id, $ids, true))
            ->sortByDesc(fn ($m) => ($rank[$m->pivot->role] ?? 0) * 1000 + (int) $m->pivot->activation)
            ->first();

        return $best ? [
            'muscle_id' => $best->id,
            'role' => $best->pivot->role,
            'activation' => $best->pivot->activation !== null ? (int) $best->pivot->activation : null,
        ] : null;
    }
}
