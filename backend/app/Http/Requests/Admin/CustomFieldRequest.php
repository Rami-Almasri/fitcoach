<?php

namespace App\Http\Requests\Admin;

use App\Models\CustomField;
use App\Rules\Admin\TranslatableValue;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CustomFieldRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('custom_fields.manage');
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        /** @var CustomField|null $field */
        $field = $this->route('custom_field');
        $req = $creating ? 'required' : 'sometimes';
        $gymId = $field ? $field->gym_id : tenant()->id();
        $entity = $this->input('entity_type', $field?->entity_type);
        $type = $this->input('type', $field?->type);

        return [
            'entity_type' => [$req, Rule::in(CustomField::ENTITIES)],
            'key' => [$req, 'string', 'max:64', 'regex:/^[a-z][a-z0-9_]*$/',
                Rule::unique('custom_fields', 'key')
                    ->where('entity_type', $entity)
                    ->where(fn ($q) => $gymId === null ? $q->whereNull('gym_id') : $q->where('gym_id', $gymId))
                    ->ignore($field?->id),
            ],
            'label' => [$req, new TranslatableValue(150, true)],
            'help_text' => ['sometimes', 'nullable', new TranslatableValue(500)],
            'type' => [$req, Rule::in(CustomField::TYPES)],
            'options' => [Rule::requiredIf(in_array($type, ['select', 'multiselect'], true) && ($creating || $this->has('type') || $this->has('options'))),
                'nullable', 'array', 'max:100'],
            'options.*' => ['required'],
            'options.*.value' => ['sometimes', 'string', 'max:100'],
            'options.*.label' => ['sometimes', new TranslatableValue(150)],
            'is_required' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'visible_to_player' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ];
    }

    public function messages(): array
    {
        return ['options.required' => __('admin.options_required')];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            foreach ((array) $this->input('options', []) as $i => $option) {
                if (! is_string($option) && ! (is_array($option) && isset($option['value']) && is_string($option['value']))) {
                    $v->errors()->add("options.{$i}", __('validation.string', ['attribute' => "options.{$i}"]));
                }
            }
        });
    }
}
