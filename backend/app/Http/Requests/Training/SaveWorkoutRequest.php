<?php

namespace App\Http\Requests\Training;

use App\Models\Exercise;
use App\Models\Program;
use App\Models\TrainingGoal;
use App\Models\Workout;
use App\Models\WorkoutExerciseGroup;
use App\Models\WorkoutSet;
use App\Rules\BelongsToTenant;
use App\Rules\Training\TranslatableText;
use App\Services\Training\TrackingFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Full nested workout payload (workout + groups + exercises + sets).
 * Set metrics are validated against each exercise's tracking_type: non-null metrics that don't apply → 422.
 */
class SaveWorkoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');

        return [
            'name' => [$creating ? 'required' : 'sometimes', 'required', new TranslatableText(150)],
            'description' => ['nullable', new TranslatableText(5000)],
            'goal_id' => ['nullable', 'integer', BelongsToTenant::for(TrainingGoal::class)],
            'difficulty' => ['nullable', 'string', 'in:'.implode(',', Workout::DIFFICULTIES)],
            'estimated_duration_minutes' => ['nullable', 'integer', 'between:1,600'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'is_template' => ['sometimes', 'boolean'],
            'template_category' => ['nullable', 'string', 'max:64'],
            'status' => ['sometimes', 'string', 'in:'.implode(',', Workout::STATUSES)],
            'program_id' => ['sometimes', 'nullable', 'integer', BelongsToTenant::for(Program::class)],

            'groups' => ['sometimes', 'array', 'max:26'],
            'groups.*.key' => ['required', 'string', 'max:8', 'distinct'],
            'groups.*.type' => ['required', 'string', 'in:'.implode(',', WorkoutExerciseGroup::TYPES)],
            'groups.*.rounds' => ['nullable', 'integer', 'between:1,100'],
            'groups.*.time_cap_seconds' => ['nullable', 'integer', 'between:1,86400'],
            'groups.*.emom_interval_seconds' => ['nullable', 'integer', 'between:5,3600'],
            'groups.*.rest_seconds' => ['nullable', 'integer', 'between:0,3600'],
            'groups.*.notes' => ['nullable', 'string', 'max:1000'],

            'exercises' => ['sometimes', 'array', 'max:60'],
            'exercises.*.id' => ['nullable', 'integer'],
            'exercises.*.exercise_id' => ['required', 'integer'],
            'exercises.*.group_key' => ['nullable', 'string', 'max:8'],
            'exercises.*.notes' => ['nullable', 'string', 'max:2000'],
            'exercises.*.coach_instructions' => ['nullable', 'string', 'max:2000'],
            'exercises.*.rest_seconds' => ['nullable', 'integer', 'between:0,3600'],
            'exercises.*.allow_substitution' => ['nullable', 'boolean'],
            'exercises.*.tempo' => ['nullable', 'string', 'max:16'],
            'exercises.*.sets' => ['sometimes', 'array', 'max:30'],
            'exercises.*.sets.*.set_type' => ['nullable', 'string', 'in:'.implode(',', WorkoutSet::TYPES)],
            'exercises.*.sets.*.reps' => ['nullable', 'integer', 'between:0,1000'],
            'exercises.*.sets.*.min_reps' => ['nullable', 'integer', 'between:0,1000'],
            'exercises.*.sets.*.max_reps' => ['nullable', 'integer', 'between:0,1000'],
            'exercises.*.sets.*.weight_kg' => ['nullable', 'numeric', 'between:0,1000'],
            'exercises.*.sets.*.min_weight_kg' => ['nullable', 'numeric', 'between:0,1000'],
            'exercises.*.sets.*.max_weight_kg' => ['nullable', 'numeric', 'between:0,1000'],
            'exercises.*.sets.*.percentage_1rm' => ['nullable', 'numeric', 'between:1,120'],
            'exercises.*.sets.*.rpe' => ['nullable', 'numeric', 'between:1,10'],
            'exercises.*.sets.*.rir' => ['nullable', 'integer', 'between:0,10'],
            'exercises.*.sets.*.rest_seconds' => ['nullable', 'integer', 'between:0,3600'],
            'exercises.*.sets.*.tempo' => ['nullable', 'string', 'max:16'],
            'exercises.*.sets.*.duration_seconds' => ['nullable', 'integer', 'between:1,86400'],
            'exercises.*.sets.*.distance_m' => ['nullable', 'numeric', 'between:0,1000000'],
            'exercises.*.sets.*.notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            $exercises = $this->input('exercises', []);
            if (! is_array($exercises) || ! $exercises) {
                return;
            }
            $groupKeys = collect($this->input('groups', []))->pluck('key')->map(fn ($k) => (string) $k)->all();
            $ids = collect($exercises)->pluck('exercise_id')->filter()->unique()->all();
            $found = Exercise::query()->whereIn('id', $ids)->get(['id', 'tracking_type'])->keyBy('id');

            foreach ($exercises as $i => $e) {
                $ex = $found->get((int) ($e['exercise_id'] ?? 0));
                if (! $ex) {
                    $validator->errors()->add("exercises.$i.exercise_id", __('validation.exists', ['attribute' => 'exercise']));
                    continue;
                }
                if (isset($e['group_key']) && $e['group_key'] !== null && ! in_array((string) $e['group_key'], $groupKeys, true)) {
                    $validator->errors()->add("exercises.$i.group_key", __('training.unknown_group'));
                }
                foreach (($e['sets'] ?? []) as $j => $set) {
                    foreach (TrackingFields::disallowed((array) $set, $ex->tracking_type) as $field) {
                        $validator->errors()->add("exercises.$i.sets.$j.$field",
                            __('training.field_not_applicable', ['field' => $field, 'type' => $ex->tracking_type]));
                    }
                    foreach ([['min_reps', 'max_reps'], ['min_weight_kg', 'max_weight_kg']] as [$min, $max]) {
                        if (isset($set[$min], $set[$max]) && (float) $set[$min] > (float) $set[$max]) {
                            $validator->errors()->add("exercises.$i.sets.$j.$min", __('training.invalid_range'));
                        }
                    }
                }
            }
        }];
    }
}
