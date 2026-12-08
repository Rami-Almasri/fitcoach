<?php

namespace App\Http\Requests\Nutrition;

use App\Models\FoodCategory;
use App\Services\Nutrition\Translatable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class FoodCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';
        $model = $this->route('foodCategory') ? FoodCategory::query()->find($this->route('foodCategory')) : null;
        $gymId = $model instanceof FoodCategory ? $model->gym_id : tenant()->id();

        return [
            'name' => [$req, Translatable::rule(120)],
            'slug' => [$req, 'string', 'alpha_dash', 'max:80',
                Rule::unique('food_categories', 'slug')
                    ->where(fn ($q) => $gymId ? $q->where('gym_id', $gymId) : $q->whereNull('gym_id'))
                    ->ignore($model instanceof FoodCategory ? $model->id : null)],
            'icon' => ['nullable', 'string', 'max:64'],
            'color' => ['nullable', 'string', 'regex:/^#[0-9a-fA-F]{3,8}$/'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ];
    }
}
