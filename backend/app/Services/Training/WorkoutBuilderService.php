<?php

namespace App\Services\Training;

use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Models\WorkoutExerciseGroup;
use App\Models\WorkoutSet;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * Saves a workout with its full nested structure (groups → exercises → sets) in ONE transaction and
 * deep-copies workouts (duplicate, template ↔ workout, program copies, per-player snapshots).
 *
 * Sync strategy: groups are matched by key, exercises by `id` (diff: update / create / delete),
 * sets are replaced per exercise (nothing references prescribed set rows).
 */
class WorkoutBuilderService
{
    public const ATTRIBUTES = [
        'name', 'description', 'goal_id', 'difficulty', 'estimated_duration_minutes', 'notes', 'is_template',
        'template_category', 'status',
    ];

    private const SET_COLUMNS = [
        'set_type', 'reps', 'min_reps', 'max_reps', 'weight_kg', 'min_weight_kg', 'max_weight_kg', 'percentage_1rm',
        'rpe', 'rir', 'rest_seconds', 'tempo', 'duration_seconds', 'distance_m', 'notes',
    ];

    public function create(array $data, User $by, array $forced = []): Workout
    {
        return DB::transaction(function () use ($data, $by, $forced) {
            $workout = new Workout(['created_by' => $by->id, 'status' => 'active']);
            $this->fillAttributes($workout, $data);
            $workout->forceFill($forced)->save();

            if (array_key_exists('exercises', $data) || array_key_exists('groups', $data)) {
                $this->syncStructure($workout, $data['groups'] ?? [], $data['exercises'] ?? []);
            }

            return $workout;
        });
    }

    public function update(Workout $workout, array $data): Workout
    {
        return DB::transaction(function () use ($workout, $data) {
            $workout = Workout::whereKey($workout->id)->lockForUpdate()->firstOrFail();
            $this->fillAttributes($workout, $data);
            $workout->save();

            if (array_key_exists('exercises', $data) || array_key_exists('groups', $data)) {
                $this->syncStructure($workout, $data['groups'] ?? [], $data['exercises'] ?? []);
            }
            $workout->touch();

            return $workout;
        });
    }

    public function fillAttributes(Workout $workout, array $data): void
    {
        foreach (self::ATTRIBUTES as $attr) {
            if (! array_key_exists($attr, $data)) {
                continue;
            }
            $value = $data[$attr];
            if (in_array($attr, $workout->translatable, true)) {
                $this->setTranslatable($workout, $attr, $value);
            } else {
                $workout->{$attr} = $value;
            }
        }
    }

    public static function setTranslatable($model, string $attr, mixed $value): void
    {
        if ($value === null || $value === '') {
            $model->{$attr} = null;

            return;
        }
        if (is_array($value)) {
            $model->setTranslations($attr, array_filter($value, fn ($v) => $v !== null && $v !== ''));
        } else {
            $model->setTranslation($attr, app()->getLocale(), (string) $value);
        }
    }

    /**
     * @param  array<int,array>  $groups
     * @param  array<int,array>  $exercises
     */
    public function syncStructure(Workout $workout, array $groups, array $exercises): void
    {
        // ---- groups (match by key) ----
        $existingGroups = $workout->groups()->get()->keyBy('group_key');
        $groupIds = [];
        foreach (array_values($groups) as $i => $g) {
            $key = (string) $g['key'];
            $attrs = [
                'group_type' => $g['type'] ?? 'superset',
                'order' => $i,
                'rounds' => $g['rounds'] ?? null,
                'time_cap_seconds' => $g['time_cap_seconds'] ?? null,
                'emom_interval_seconds' => $g['emom_interval_seconds'] ?? null,
                'rest_seconds' => $g['rest_seconds'] ?? null,
                'notes' => $g['notes'] ?? null,
            ];
            $group = $existingGroups->get($key);
            if ($group) {
                $group->fill($attrs)->save();
            } else {
                $group = $workout->groups()->create(['group_key' => $key] + $attrs);
            }
            $groupIds[$key] = $group->id;
        }

        // ---- exercises (diff by id) ----
        $existing = $workout->exercises()->get()->keyBy('id');
        $keep = [];
        $setRows = [];
        $now = now();
        foreach (array_values($exercises) as $i => $e) {
            $attrs = [
                'exercise_id' => (int) $e['exercise_id'],
                'group_id' => isset($e['group_key']) && $e['group_key'] !== null ? ($groupIds[(string) $e['group_key']] ?? null) : null,
                'order' => $i,
                'notes' => $e['notes'] ?? null,
                'coach_instructions' => $e['coach_instructions'] ?? null,
                'rest_seconds' => $e['rest_seconds'] ?? null,
                'allow_substitution' => array_key_exists('allow_substitution', $e) && $e['allow_substitution'] !== null
                    ? (bool) $e['allow_substitution'] : null,
                'tempo' => $e['tempo'] ?? null,
            ];
            $we = isset($e['id']) ? $existing->get((int) $e['id']) : null;
            if ($we) {
                $we->fill($attrs)->save();
                WorkoutSet::where('workout_exercise_id', $we->id)->delete();
            } else {
                $we = $workout->exercises()->create($attrs);
            }
            $keep[] = $we->id;

            foreach (array_values($e['sets'] ?? []) as $j => $s) {
                $setRows[] = $this->setRow($we->id, $j, $s, $now);
            }
        }

        $toDelete = $existing->keys()->diff($keep)->all();
        if ($toDelete) {
            WorkoutExercise::whereIn('id', $toDelete)->delete();
        }
        // Groups no longer present in the payload.
        WorkoutExerciseGroup::where('workout_id', $workout->id)
            ->when($groupIds, fn ($q) => $q->whereNotIn('id', array_values($groupIds)))
            ->delete();

        foreach (array_chunk($setRows, 500) as $chunk) {
            WorkoutSet::insert($chunk);
        }

        $workout->unsetRelation('groups')->unsetRelation('exercises');
    }

    private function setRow(int $workoutExerciseId, int $order, array $s, $now): array
    {
        $row = ['workout_exercise_id' => $workoutExerciseId, 'order' => $order, 'created_at' => $now, 'updated_at' => $now];
        foreach (self::SET_COLUMNS as $col) {
            $row[$col] = $s[$col] ?? null;
        }
        $row['set_type'] = $row['set_type'] ?: 'working';

        return $row;
    }

    /**
     * Deep copy a workout. $setTransform (optional) receives and returns a set attribute array
     * (used for "+x% load" when duplicating program weeks).
     */
    public function copy(Workout $source, array $overrides = [], ?callable $setTransform = null): Workout
    {
        return DB::transaction(function () use ($source, $overrides, $setTransform) {
            $source->loadMissing(['groups', 'exercises.sets']);

            $copy = $source->replicate(['created_at', 'updated_at', 'deleted_at']);
            $copy->forceFill(array_merge(['source_workout_id' => $source->id], $overrides));
            $copy->save();

            $groupMap = [];
            foreach ($source->groups as $g) {
                $new = $g->replicate(['created_at', 'updated_at']);
                $new->workout_id = $copy->id;
                $new->save();
                $groupMap[$g->id] = $new->id;
            }

            $now = now();
            $setRows = [];
            foreach ($source->exercises as $we) {
                $newWe = $we->replicate(['created_at', 'updated_at']);
                $newWe->workout_id = $copy->id;
                $newWe->group_id = $we->group_id ? ($groupMap[$we->group_id] ?? null) : null;
                $newWe->save();
                foreach ($we->sets as $set) {
                    $attrs = Arr::only($set->getAttributes(), array_merge(self::SET_COLUMNS, ['order']));
                    if ($setTransform) {
                        $attrs = $setTransform($attrs);
                    }
                    $setRows[] = array_merge($attrs, [
                        'workout_exercise_id' => $newWe->id, 'created_at' => $now, 'updated_at' => $now,
                    ]);
                }
            }
            foreach (array_chunk($setRows, 500) as $chunk) {
                WorkoutSet::insert($chunk);
            }

            return $copy;
        });
    }

    /** Set transform multiplying absolute loads by $factor and rounding to $roundTo kg. */
    public static function loadTransform(float $factor, float $roundTo = 0.5): callable
    {
        return function (array $attrs) use ($factor, $roundTo) {
            foreach (['weight_kg', 'min_weight_kg', 'max_weight_kg'] as $f) {
                if (isset($attrs[$f]) && $attrs[$f] !== null && (float) $attrs[$f] > 0) {
                    $v = (float) $attrs[$f] * $factor;
                    $attrs[$f] = $roundTo > 0 ? round($v / $roundTo) * $roundTo : round($v, 2);
                }
            }

            return $attrs;
        };
    }
}
