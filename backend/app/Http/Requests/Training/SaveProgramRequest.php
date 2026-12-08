<?php

namespace App\Http\Requests\Training;

use App\Models\Media;
use App\Models\Program;
use App\Models\TrainingGoal;
use App\Models\Workout;
use App\Rules\BelongsToTenant;
use App\Rules\Training\TranslatableText;
use App\Services\Training\ProgressionService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/** Program with nested phases → weeks → days → workouts (workout ids must be visible in the gym). */
class SaveProgramRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');

        return array_merge([
            'name' => [$creating ? 'required' : 'sometimes', 'required', new TranslatableText(150)],
            'description' => ['nullable', new TranslatableText(5000)],
            'goal_id' => ['nullable', 'integer', BelongsToTenant::for(TrainingGoal::class)],
            'difficulty' => ['nullable', 'string', 'in:'.implode(',', Workout::DIFFICULTIES)],
            'is_template' => ['sometimes', 'boolean'],
            'status' => ['sometimes', 'string', 'in:draft,archived'],
            'cover_media_id' => ['nullable', 'integer', BelongsToTenant::for(Media::class,
                fn ($q) => $q->where(fn ($q) => $q->whereNull('gym_id')->orWhere('gym_id', tenant()->id())))],
            'notes' => ['nullable', 'string', 'max:5000'],

            'phases' => ['sometimes', 'array', 'max:12'],
            'phases.*.name' => ['nullable', new TranslatableText(120)],
            'phases.*.notes' => ['nullable', 'string', 'max:2000'],
            'phases.*.weeks' => ['sometimes', 'array', 'max:52'],
        ], self::weekRules('phases.*.weeks.*.'), ProgressionService::validationRules());
    }

    public static function weekRules(string $p): array
    {
        return [
            $p.'week_number' => ['required', 'integer', 'between:1,104'],
            $p.'notes' => ['nullable', 'string', 'max:2000'],
            $p.'deload' => ['sometimes', 'boolean'],
            $p.'days' => ['sometimes', 'array', 'max:7'],
            $p.'days.*.day_number' => ['required', 'integer', 'between:1,7'],
            $p.'days.*.name' => ['nullable', new TranslatableText(120)],
            $p.'days.*.is_rest_day' => ['sometimes', 'boolean'],
            $p.'days.*.workouts' => ['sometimes', 'array', 'max:5'],
            $p.'days.*.workouts.*.workout_id' => ['required', 'integer'],
            $p.'days.*.workouts.*.order' => ['nullable', 'integer', 'between:0,20'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty() || ! is_array($this->input('phases'))) {
                return;
            }
            $weekNumbers = [];
            $workoutIds = [];
            foreach ($this->input('phases') as $pi => $phase) {
                foreach (($phase['weeks'] ?? []) as $wi => $week) {
                    $n = (int) $week['week_number'];
                    if (isset($weekNumbers[$n])) {
                        $validator->errors()->add("phases.$pi.weeks.$wi.week_number", __('training.week_exists'));
                    }
                    $weekNumbers[$n] = true;
                    $days = [];
                    foreach (($week['days'] ?? []) as $di => $day) {
                        if (isset($days[(int) $day['day_number']])) {
                            $validator->errors()->add("phases.$pi.weeks.$wi.days.$di.day_number", __('validation.distinct', ['attribute' => 'day_number']));
                        }
                        $days[(int) $day['day_number']] = true;
                        foreach (($day['workouts'] ?? []) as $oi => $dw) {
                            $workoutIds["phases.$pi.weeks.$wi.days.$di.workouts.$oi.workout_id"] = (int) $dw['workout_id'];
                        }
                    }
                }
            }
            if ($workoutIds) {
                // Visible: gym library/templates, or workouts already owned by this program. Never player snapshots.
                $programId = $this->route('program') ? (int) $this->route('program') : null;
                $found = Workout::query()->whereIn('id', array_unique($workoutIds))->whereNull('player_id')
                    ->where(fn ($q) => $q->whereNull('program_id')->when($programId, fn ($q) => $q->orWhere('program_id', $programId)))
                    ->pluck('id')->flip();
                foreach ($workoutIds as $path => $id) {
                    if (! isset($found[$id])) {
                        $validator->errors()->add($path, __('validation.exists', ['attribute' => 'workout']));
                    }
                }
            }
        }];
    }
}
