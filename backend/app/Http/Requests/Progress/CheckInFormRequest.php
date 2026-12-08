<?php

namespace App\Http\Requests\Progress;

use App\Models\CheckInForm;
use App\Models\CheckInQuestion;
use App\Rules\Progress\Translatable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Nested save: form fields + full ordered list of questions. */
class CheckInFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, Translatable::make(150)],
            'description' => ['nullable', new Translatable(2000, false)],
            'frequency' => [$req, Rule::in(CheckInForm::FREQUENCIES)],
            'custom_days' => ['nullable', 'integer', 'between:1,365', 'required_if:frequency,custom'],
            'due_weekday' => ['nullable', 'integer', 'between:0,6'],
            'is_active' => ['sometimes', 'boolean'],
            'questions' => [$this->isMethod('post') ? 'required' : 'sometimes', 'array', 'min:1', 'max:60'],
            'questions.*.id' => ['nullable', 'integer'],
            'questions.*.type' => ['required', Rule::in(CheckInQuestion::TYPES)],
            'questions.*.label' => ['required', Translatable::make(300)],
            'questions.*.help_text' => ['nullable', new Translatable(1000, false)],
            'questions.*.options' => ['nullable', 'array', 'max:50'],
            'questions.*.options.*.value' => ['required', 'string', 'max:100'],
            'questions.*.options.*.label' => ['required', Translatable::make(200)],
            'questions.*.min' => ['nullable', 'numeric'],
            'questions.*.max' => ['nullable', 'numeric'],
            'questions.*.is_required' => ['sometimes', 'boolean'],
            'questions.*.metric_key' => ['nullable', Rule::in(CheckInQuestion::METRIC_KEYS)],
        ];
    }

    public function after(): array
    {
        return [function (Validator $v) {
            foreach ((array) $this->input('questions', []) as $i => $q) {
                $type = $q['type'] ?? null;
                if (in_array($type, ['select', 'multiselect'], true) && empty($q['options'])) {
                    $v->errors()->add("questions.{$i}.options", __('progress.question_options_required'));
                }
                if (isset($q['options']) && is_array($q['options'])) {
                    $values = array_column($q['options'], 'value');
                    if (count($values) !== count(array_unique($values))) {
                        $v->errors()->add("questions.{$i}.options", __('validation.distinct', ['attribute' => 'options']));
                    }
                }
                if (isset($q['min'], $q['max']) && is_numeric($q['min']) && is_numeric($q['max']) && $q['min'] >= $q['max']) {
                    $v->errors()->add("questions.{$i}.max", __('validation.gt.numeric', ['attribute' => 'max', 'value' => $q['min']]));
                }
            }
        }];
    }
}
