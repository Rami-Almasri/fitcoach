<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MealPlanItem extends Model
{
    protected $fillable = [
        'meal_plan_meal_id', 'food_item_id', 'quantity', 'serving_unit_id', 'notes', 'order',
        'calories', 'protein_g', 'carbs_g', 'fat_g',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'float',
            'calories' => 'float',
            'protein_g' => 'float',
            'carbs_g' => 'float',
            'fat_g' => 'float',
        ];
    }

    public function meal(): BelongsTo
    {
        return $this->belongsTo(MealPlanMeal::class, 'meal_plan_meal_id');
    }

    public function food(): BelongsTo
    {
        return $this->belongsTo(FoodItem::class, 'food_item_id')->withTrashed();
    }

    public function servingUnit(): BelongsTo
    {
        return $this->belongsTo(ServingUnit::class);
    }
}
