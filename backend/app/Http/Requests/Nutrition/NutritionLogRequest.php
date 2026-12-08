<?php

namespace App\Http\Requests\Nutrition;

use App\Models\FoodItem;
use App\Models\NutritionLog;
use App\Models\ServingUnit;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * With food_item_id: macros are computed on the server (any client macros are ignored).
 * Without it: custom_name + calories are required (protein/carbs/fat optional).
 */
class NutritionLogRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $req = $creating ? 'required' : 'sometimes';
        $existing = $this->route('log') ? NutritionLog::query()->find($this->route('log')) : null;
        $hasFood = $this->filled('food_item_id') || (! $creating && ! $this->has('food_item_id') && $existing instanceof NutritionLog && $existing->food_item_id);

        return [
            'log_date' => [$req, 'date', 'after:2000-01-01', 'before_or_equal:'.now()->addDays(1)->toDateString()],
            'meal_slot' => [$req, Rule::in(NutritionLog::SLOTS)],
            'food_item_id' => ['nullable', 'integer', BelongsToTenant::for(FoodItem::class, fn ($q) => $q->where('is_active', true))],
            'custom_name' => [$hasFood || ! $creating ? 'nullable' : 'required', 'string', 'max:150'],
            'quantity' => ['nullable', 'numeric', 'gt:0', 'max:100000'],
            'serving_unit_id' => ['nullable', 'integer', BelongsToTenant::for(ServingUnit::class)],
            'calories' => [$hasFood || ! $creating ? 'nullable' : 'required', 'numeric', 'min:0', 'max:20000'],
            'protein_g' => ['nullable', 'numeric', 'min:0', 'max:5000'],
            'carbs_g' => ['nullable', 'numeric', 'min:0', 'max:5000'],
            'fat_g' => ['nullable', 'numeric', 'min:0', 'max:5000'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
