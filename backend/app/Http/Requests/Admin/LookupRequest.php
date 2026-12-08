<?php

namespace App\Http\Requests\Admin;

use App\Rules\Admin\TranslatableValue;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Experience levels & training goals (shared library rows). */
class LookupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('lookups.manage');
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $table = str_contains((string) $this->route()?->getName(), 'training-goals') ? 'training_goals' : 'experience_levels';
        $class = $table === 'training_goals' ? \App\Models\TrainingGoal::class : \App\Models\ExperienceLevel::class;
        $model = $this->route('id') ? $class::query()->find((int) $this->route('id')) : null;
        $gymId = $model ? $model->gym_id : tenant()->id();

        $rules = [
            'name' => [$creating ? 'required' : 'sometimes', new TranslatableValue(150, true)],
            'description' => ['sometimes', 'nullable', new TranslatableValue(2000)],
            'slug' => ['sometimes', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique($table, 'slug')
                    ->where(fn ($q) => $gymId === null ? $q->whereNull('gym_id') : $q->where('gym_id', $gymId))
                    ->ignore($model?->id),
            ],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ];

        if ($table === 'experience_levels') {
            $rules['rank'] = ['sometimes', 'integer', 'min:0', 'max:255'];
        } else {
            $rules['icon'] = ['sometimes', 'nullable', 'string', 'max:64', 'regex:/^[a-z0-9_\-]+$/'];
            $rules['color'] = ['sometimes', 'nullable', 'string', 'regex:/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/'];
            $rules['metadata'] = ['sometimes', 'nullable', 'array'];
        }

        return $rules;
    }
}
