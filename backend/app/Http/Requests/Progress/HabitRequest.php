<?php

namespace App\Http\Requests\Progress;

use App\Models\Habit;
use App\Rules\Progress\Translatable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class HabitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, Translatable::make(120)],
            'description' => ['nullable', new Translatable(1000, false)],
            'icon' => ['nullable', 'string', 'max:64'],
            'color' => ['nullable', 'string', 'max:16', 'regex:/^#?[0-9A-Fa-f]{3,8}$/'],
            'frequency' => [$req, Rule::in(Habit::FREQUENCIES)],
            'days' => ['nullable', 'array', 'required_if:frequency,specific_days', 'max:7'],
            'days.*' => ['integer', 'between:0,6', 'distinct'],
            'target_value' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'unit' => ['nullable', 'string', 'max:24'],
            'metric_key' => ['nullable', Rule::in(Habit::METRIC_KEYS)],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
