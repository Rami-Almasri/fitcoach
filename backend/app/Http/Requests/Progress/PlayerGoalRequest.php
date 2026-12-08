<?php

namespace App\Http\Requests\Progress;

use App\Models\TrainingGoal;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;

class PlayerGoalRequest extends FormRequest
{
    public const STATUSES = ['active', 'achieved', 'abandoned'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'title' => [$req, 'string', 'max:255'],
            'training_goal_id' => ['nullable', 'integer', BelongsToTenant::for(TrainingGoal::class)],
            'is_primary' => ['sometimes', 'boolean'],
            'target_weight_kg' => ['nullable', 'numeric', 'between:20,400'],
            'target_body_fat' => ['nullable', 'numeric', 'between:2,70'],
            'target_value' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'target_unit' => ['nullable', 'string', 'max:16'],
            'target_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'status' => ['sometimes', 'in:'.implode(',', self::STATUSES)],
        ];
    }
}
