<?php

namespace App\Http\Requests\Nutrition;

use Illuminate\Foundation\Http\FormRequest;

class NutritionTargetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'calories' => ['nullable', 'integer', 'min:0', 'max:20000', 'required_without_all:protein_g,carbs_g,fat_g,water_ml'],
            'protein_g' => ['nullable', 'numeric', 'min:0', 'max:2000'],
            'carbs_g' => ['nullable', 'numeric', 'min:0', 'max:2000'],
            'fat_g' => ['nullable', 'numeric', 'min:0', 'max:2000'],
            'water_ml' => ['nullable', 'integer', 'min:0', 'max:20000'],
            'effective_from' => ['nullable', 'date', 'after:2000-01-01'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
