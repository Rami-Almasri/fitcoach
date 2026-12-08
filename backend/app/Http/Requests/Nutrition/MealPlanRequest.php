<?php

namespace App\Http\Requests\Nutrition;

use App\Models\FoodItem;
use App\Models\MealPlan;
use App\Models\ServingUnit;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Full nested document: plan + meals[] + meals[].items[] (macros are computed server-side). */
class MealPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:5000'],
            'goal' => ['nullable', 'string', 'max:64'],
            'is_template' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(MealPlan::STATUSES)],
            'meals' => [$this->isMethod('post') ? 'present' : 'sometimes', 'array', 'max:12'],
            'meals.*.name' => ['required', 'string', 'max:120'],
            'meals.*.time_of_day' => ['nullable', 'date_format:H:i'],
            'meals.*.notes' => ['nullable', 'string', 'max:1000'],
            'meals.*.items' => ['nullable', 'array', 'max:40'],
            'meals.*.items.*.food_item_id' => ['required', 'integer', BelongsToTenant::for(FoodItem::class)],
            'meals.*.items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:100000'],
            'meals.*.items.*.serving_unit_id' => ['nullable', 'integer', BelongsToTenant::for(ServingUnit::class)],
            'meals.*.items.*.notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
