<?php

namespace App\Http\Resources\Training;

use App\Models\Workout;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Workout with (when loaded) its nested structure. Labels (A1, A2, B...) are derived from order:
 * each group or standalone exercise takes the next letter; grouped exercises are numbered inside the group.
 *
 * @mixin Workout
 */
class WorkoutResource extends JsonResource
{
    private bool $withTranslations = false;

    public function withTranslations(bool $on = true): static
    {
        $this->withTranslations = $on;

        return $this;
    }

    public function toArray(Request $request): array
    {
        /** @var Workout $w */
        $w = $this->resource;
        $structure = $w->relationLoaded('exercises') && $w->relationLoaded('groups');

        return [
            'id' => $w->id,
            'name' => $w->name,
            'description' => $w->description,
            'goal_id' => $w->goal_id,
            'goal' => $this->whenLoaded('goal', fn () => $w->goal ? ['id' => $w->goal->id, 'name' => $w->goal->name] : null),
            'difficulty' => $w->difficulty,
            'estimated_duration_minutes' => $w->estimated_duration_minutes,
            'notes' => $w->notes,
            'is_template' => $w->is_template,
            'template_category' => $w->template_category,
            'status' => $w->status,
            'source_workout_id' => $w->source_workout_id,
            'program_id' => $w->program_id,
            'player_id' => $w->player_id,
            'created_by' => $this->whenLoaded('creator', fn () => $w->creator ? ['id' => $w->creator->id, 'name' => $w->creator->name] : null),
            'exercise_count' => $w->exercises_count ?? ($w->relationLoaded('exercises') ? $w->exercises->count() : null),
            'groups' => $this->when($structure, fn () => self::groups($w)),
            'exercises' => $this->when($structure, fn () => self::exercises($w)),
            'translations' => $this->when($this->withTranslations, fn () => [
                'name' => $w->getTranslations('name'),
                'description' => $w->getTranslations('description'),
            ]),
            'deleted_at' => $w->deleted_at?->toIso8601String(),
            'created_at' => $w->created_at?->toIso8601String(),
            'updated_at' => $w->updated_at?->toIso8601String(),
        ];
    }

    /** @return array<int,string> workout_exercise_id → label */
    public static function labels(Workout $w): array
    {
        $labels = [];
        $groupLetters = [];
        $groupCounters = [];
        $letter = 0;
        foreach ($w->exercises as $we) {
            if ($we->group_id) {
                if (! isset($groupLetters[$we->group_id])) {
                    $groupLetters[$we->group_id] = self::letter($letter++);
                    $groupCounters[$we->group_id] = 0;
                }
                $labels[$we->id] = $groupLetters[$we->group_id].(++$groupCounters[$we->group_id]);
            } else {
                $labels[$we->id] = self::letter($letter++);
            }
        }

        return $labels;
    }

    private static function letter(int $i): string
    {
        $s = '';
        do {
            $s = chr(65 + ($i % 26)).$s;
            $i = intdiv($i, 26) - 1;
        } while ($i >= 0);

        return $s;
    }

    public static function groups(Workout $w): array
    {
        $labels = self::labels($w);
        $byGroup = $w->exercises->groupBy('group_id');

        return $w->groups->map(function ($g) use ($labels, $byGroup) {
            $first = optional($byGroup->get($g->id))->first();

            return [
                'id' => $g->id,
                'key' => $g->group_key,
                'type' => $g->group_type,
                'label' => $first ? rtrim($labels[$first->id] ?? '', '0123456789') : null,
                'order' => $g->order,
                'rounds' => $g->rounds,
                'time_cap_seconds' => $g->time_cap_seconds,
                'emom_interval_seconds' => $g->emom_interval_seconds,
                'rest_seconds' => $g->rest_seconds,
                'notes' => $g->notes,
            ];
        })->values()->all();
    }

    public static function exercises(Workout $w, ?int $defaultRest = null): array
    {
        $labels = self::labels($w);
        $groupKeys = $w->groups->pluck('group_key', 'id');

        return $w->exercises->map(fn ($we) => [
            'id' => $we->id,
            'label' => $labels[$we->id] ?? null,
            'exercise_id' => $we->exercise_id,
            'exercise' => $we->relationLoaded('exercise') && $we->exercise ? (new ExerciseBriefResource($we->exercise))->resolve() : null,
            'group_key' => $we->group_id ? ($groupKeys[$we->group_id] ?? null) : null,
            'order' => $we->order,
            'notes' => $we->notes,
            'coach_instructions' => $we->coach_instructions,
            'rest_seconds' => $we->rest_seconds,
            'effective_rest_seconds' => $defaultRest !== null ? ($we->rest_seconds ?? $defaultRest) : null,
            'allow_substitution' => $we->allow_substitution,
            'tempo' => $we->tempo,
            'sets' => $we->relationLoaded('sets') ? $we->sets->map(fn ($s) => [
                'id' => $s->id,
                'order' => $s->order,
                'set_type' => $s->set_type,
                'reps' => $s->reps,
                'min_reps' => $s->min_reps,
                'max_reps' => $s->max_reps,
                'weight_kg' => $s->weight_kg,
                'min_weight_kg' => $s->min_weight_kg,
                'max_weight_kg' => $s->max_weight_kg,
                'percentage_1rm' => $s->percentage_1rm,
                'rpe' => $s->rpe,
                'rir' => $s->rir,
                'rest_seconds' => $s->rest_seconds,
                'tempo' => $s->tempo,
                'duration_seconds' => $s->duration_seconds,
                'distance_m' => $s->distance_m,
                'notes' => $s->notes,
            ])->values()->all() : [],
        ])->values()->all();
    }
}
