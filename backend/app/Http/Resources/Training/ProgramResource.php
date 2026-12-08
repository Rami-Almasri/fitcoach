<?php

namespace App\Http\Resources\Training;

use App\Models\Program;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Program */
class ProgramResource extends JsonResource
{
    private bool $withTranslations = false;

    public function withTranslations(bool $on = true): static
    {
        $this->withTranslations = $on;

        return $this;
    }

    public function toArray(Request $request): array
    {
        /** @var Program $p */
        $p = $this->resource;
        $tr = $this->withTranslations;

        return [
            'id' => $p->id,
            'name' => $p->name,
            'description' => $p->description,
            'goal_id' => $p->goal_id,
            'goal' => $this->whenLoaded('goal', fn () => $p->goal ? ['id' => $p->goal->id, 'name' => $p->goal->name] : null),
            'difficulty' => $p->difficulty,
            'duration_weeks' => $p->duration_weeks,
            'is_template' => $p->is_template,
            'status' => $p->status,
            'cover_media_id' => $p->cover_media_id,
            'cover_url' => $this->whenLoaded('cover', fn () => $p->cover?->url()),
            'progression_rules' => $p->progression_rules ?? [],
            'notes' => $p->notes,
            'source_program_id' => $p->source_program_id,
            'created_by' => $this->whenLoaded('creator', fn () => $p->creator ? ['id' => $p->creator->id, 'name' => $p->creator->name] : null),
            'active_assignments_count' => $this->when(isset($p->active_assignments_count), fn () => (int) $p->active_assignments_count),
            'phases' => $this->whenLoaded('phases', fn () => $p->phases->map(fn ($phase) => [
                'id' => $phase->id,
                'name' => $phase->name,
                'translations' => $tr ? ['name' => $phase->getTranslations('name')] : null,
                'order' => $phase->order,
                'notes' => $phase->notes,
                'weeks' => $phase->relationLoaded('weeks') ? $phase->weeks->map(fn ($week) => [
                    'id' => $week->id,
                    'week_number' => $week->week_number,
                    'notes' => $week->notes,
                    'deload' => $week->deload,
                    'days' => $week->relationLoaded('days') ? $week->days->map(fn ($day) => [
                        'id' => $day->id,
                        'day_number' => $day->day_number,
                        'name' => $day->name,
                        'is_rest_day' => $day->is_rest_day,
                        'workouts' => $day->relationLoaded('dayWorkouts') ? $day->dayWorkouts->map(fn ($dw) => [
                            'id' => $dw->id,
                            'workout_id' => $dw->workout_id,
                            'order' => $dw->order,
                            'workout' => $dw->relationLoaded('workout') && $dw->workout ? [
                                'id' => $dw->workout->id,
                                'name' => $dw->workout->name,
                                'difficulty' => $dw->workout->difficulty,
                                'estimated_duration_minutes' => $dw->workout->estimated_duration_minutes,
                                'exercise_count' => $dw->workout->exercises_count,
                            ] : null,
                        ])->values()->all() : [],
                    ])->values()->all() : [],
                ])->values()->all() : [],
            ])->values()->all()),
            'translations' => $this->when($tr, fn () => [
                'name' => $p->getTranslations('name'),
                'description' => $p->getTranslations('description'),
            ]),
            'deleted_at' => $p->deleted_at?->toIso8601String(),
            'created_at' => $p->created_at?->toIso8601String(),
            'updated_at' => $p->updated_at?->toIso8601String(),
        ];
    }
}
