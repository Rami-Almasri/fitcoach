<?php

namespace App\Http\Requests\Admin\Player;

use App\Models\TrainingGoal;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PlayerGoalRequest extends FormRequest
{
    public const STATUSES = ['active', 'achieved', 'abandoned', 'paused'];

    public function authorize(): bool
    {
        return true; // PlayerPolicy::update in controller
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'title' => [$req, 'string', 'max:255'],
            'training_goal_id' => ['sometimes', 'nullable', 'integer', BelongsToTenant::for(TrainingGoal::class)],
            'is_primary' => ['sometimes', 'boolean'],
            'target_weight_kg' => ['sometimes', 'nullable', 'numeric', 'between:20,400'],
            'target_body_fat' => ['sometimes', 'nullable', 'numeric', 'between:1,70'],
            'target_exercise_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'target_value' => ['sometimes', 'nullable', 'numeric', 'between:0,999999'],
            'target_unit' => ['sometimes', 'nullable', 'string', 'max:16'],
            'target_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'status' => ['sometimes', Rule::in(self::STATUSES)],
            'notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ];
    }
}
