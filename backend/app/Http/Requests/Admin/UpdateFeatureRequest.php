<?php

namespace App\Http\Requests\Admin;

use App\Rules\Admin\TranslatableValue;
use Illuminate\Foundation\Http\FormRequest;

/** Platform feature catalogue update (default + active state + labels). */
class UpdateFeatureRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('admin.platform') && $this->user()->can('features.manage');
    }

    public function rules(): array
    {
        return [
            'default_enabled' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'name' => ['sometimes', new TranslatableValue(100, true)],
            'description' => ['sometimes', 'nullable', new TranslatableValue(500)],
            'group' => ['sometimes', 'nullable', 'string', 'max:64'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ];
    }
}
