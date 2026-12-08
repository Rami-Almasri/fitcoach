<?php

namespace App\Http\Requests\Admin\Gym;

use App\Models\Feature;
use Illuminate\Foundation\Http\FormRequest;

/** {features: {key: bool|null}} — null removes the gym override (back to platform default). */
class UpdateGymFeaturesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('admin.platform');
    }

    public function rules(): array
    {
        return [
            'features' => ['required', 'array', function ($attr, $value, $fail) {
                if (! is_array($value)) {
                    return;
                }
                $unknown = array_diff(array_keys($value), Feature::pluck('key')->all());
                if ($unknown) {
                    $fail(__('validation.in', ['attribute' => 'features: '.implode(', ', $unknown)]));
                }
            }],
            'features.*' => ['nullable', 'boolean'],
        ];
    }
}
