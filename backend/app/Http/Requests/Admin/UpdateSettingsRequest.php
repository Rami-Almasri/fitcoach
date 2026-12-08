<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/** {values: {key: value}}; per-key validation is delegated to SettingsService definitions. */
class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('settings.manage');
    }

    public function rules(): array
    {
        return [
            'values' => ['required', 'array', 'min:1', 'max:200'],
        ];
    }
}
