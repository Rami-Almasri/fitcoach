<?php

namespace App\Http\Requests\Nutrition;

use App\Models\FoodCategory;
use App\Models\FoodItem;
use App\Models\ServingUnit;
use App\Rules\BelongsToTenant;
use App\Services\Nutrition\Translatable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class FoodItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';
        $food = $this->route('food') ? FoodItem::query()->find($this->route('food')) : null;
        $gymId = $food instanceof FoodItem ? $food->gym_id : tenant()->id();
        $nutrient = fn (int $max) => ['nullable', 'numeric', 'min:0', 'max:'.$max];

        return [
            'name' => [$req, Translatable::rule(255)],
            'brand' => ['nullable', 'string', 'max:120'],
            'category_id' => ['nullable', 'integer', BelongsToTenant::for(FoodCategory::class)],
            'serving_size' => [$req, 'numeric', 'gt:0', 'max:100000'],
            'serving_unit_id' => [$req, 'integer', BelongsToTenant::for(ServingUnit::class)],
            'calories' => [$req, 'numeric', 'min:0', 'max:20000'],
            'protein_g' => [$req, 'numeric', 'min:0', 'max:5000'],
            'carbs_g' => [$req, 'numeric', 'min:0', 'max:5000'],
            'fat_g' => [$req, 'numeric', 'min:0', 'max:5000'],
            'fiber_g' => $nutrient(5000),
            'sugar_g' => $nutrient(5000),
            'sodium_mg' => $nutrient(100000),
            'barcode' => ['nullable', 'string', 'max:64', 'regex:/^[0-9A-Za-z\-]+$/',
                Rule::unique('food_items', 'barcode')
                    ->where(fn ($q) => $gymId ? $q->where('gym_id', $gymId) : $q->whereNull('gym_id'))
                    ->ignore($food instanceof FoodItem ? $food->id : null)],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
