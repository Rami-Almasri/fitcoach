<?php

namespace App\Http\Resources\Library;

use App\Services\Exercises\ExercisePrescriptionSchema;
use Illuminate\Http\Request;

/**
 * Full exercise detail. Expects: muscles, equipment, categories, movementPattern, media.media,
 * alternatives, progressions, regressions eager loaded.
 *
 * @mixin \App\Models\Exercise
 */
class ExerciseDetailResource extends ExerciseResource
{
    public const HISTORY_SERVICE = 'App\\Services\\Training\\ExerciseHistoryService';

    public function toArray(Request $request): array
    {
        $base = parent::toArray($request);
        $schema = app(ExercisePrescriptionSchema::class)->forExercise($this->resource);

        $detail = [
            'instructions' => $this->tr('instructions'),
            'setup_instructions' => $this->tr('setup_instructions'),
            'execution_instructions' => $this->tr('execution_instructions'),
            'breathing_instructions' => $this->tr('breathing_instructions'),
            'common_mistakes' => $this->tr('common_mistakes'),
            'safety_notes' => $this->tr('safety_notes'),
            'seo_title' => $this->tr('seo_title'),
            'seo_description' => $this->tr('seo_description'),
            'stabilizer_muscles' => $this->whenLoaded('muscles', fn () => $this->musclesByRole($request, 'stabilizer')),
            'video_embed_url' => \App\Rules\VideoUrl::embedUrl($this->video_url),
            'media' => $this->whenLoaded('media', fn () => ExerciseMediaResource::collection($this->media)->resolve($request)),
            'alternatives' => $this->whenLoaded('alternatives', fn () => $this->compactRelated($this->alternatives)),
            'progressions' => $this->whenLoaded('progressions', fn () => $this->compactRelated($this->progressions)),
            'regressions' => $this->whenLoaded('regressions', fn () => $this->compactRelated($this->regressions)),
            'prescription_fields' => $schema['prescription_fields'],
            'log_fields' => $schema['log_fields'],
            'primary_metric' => $schema['primary_metric'],
            'can_substitute' => (bool) $this->allow_substitution,
            'gym_id' => $this->when(! $this->isPublic($request), $this->gym_id),
            'updated_at' => $this->when(! $this->isPublic($request), fn () => $this->updated_at?->toIso8601String()),
        ];

        if ($request->attributes->get('library.translations')) {
            $detail += $this->translationsFor($request, [
                'name', 'description', 'instructions', 'setup_instructions', 'execution_instructions',
                'breathing_instructions', 'common_mistakes', 'safety_notes', 'seo_title', 'seo_description',
            ]);
            $detail['relations'] = $this->relationsForEdit();
            $detail['muscles'] = $this->relationLoaded('muscles')
                ? $this->muscles->map(fn ($m) => ['id' => $m->id, 'role' => $m->pivot->role, 'activation' => $m->pivot->activation !== null ? (int) $m->pivot->activation : null])->values()->all()
                : [];
        }

        // Hook for personal training history (built by the Training module). Only present when that service exists.
        if (! $this->isPublic($request) && ($user = $request->user()) && class_exists(self::HISTORY_SERVICE)) {
            try {
                $detail['personal'] = app(self::HISTORY_SERVICE)->summaryFor($this->resource, $user);
            } catch (\Throwable $e) {
                report($e);
                $detail['personal'] = null;
            }
        }

        return array_merge($base, $detail);
    }

    private function compactRelated($items): array
    {
        $locale = app()->getLocale();

        return $items->map(fn ($e) => [
            'id' => $e->id,
            'slug' => $e->slug,
            'name' => $e->getTranslation('name', $locale) ?: null,
            'difficulty' => $e->difficulty,
            'tracking_type' => $e->tracking_type,
            'thumbnail_url' => $e->thumbnail_url,
            'reason' => $e->pivot->reason,
            'notes' => $this->pivotNotes($e->pivot->notes, $locale),
            'sort_order' => (int) $e->pivot->sort_order,
        ])->values()->all();
    }

    private function relationsForEdit(): array
    {
        $out = [];
        foreach (['alternatives' => 'alternative', 'progressions' => 'progression', 'regressions' => 'regression'] as $rel => $type) {
            if (! $this->relationLoaded($rel)) {
                continue;
            }
            foreach ($this->{$rel} as $e) {
                $out[] = [
                    'related_exercise_id' => $e->id,
                    'type' => $type,
                    'reason' => $e->pivot->reason,
                    'notes' => (object) (json_decode((string) $e->pivot->notes, true) ?: []),
                    'sort_order' => (int) $e->pivot->sort_order,
                ];
            }
        }

        return $out;
    }

    private function pivotNotes(?string $json, string $locale): ?string
    {
        if (! $json) {
            return null;
        }
        $notes = json_decode($json, true);
        if (! is_array($notes)) {
            return $json;
        }

        return ($notes[$locale] ?? null) ?: ($notes[config('app.fallback_locale', 'en')] ?? null) ?: null;
    }
}
