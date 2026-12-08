<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MealPlanMeal extends Model
{
    protected $fillable = ['meal_plan_id', 'name', 'time_of_day', 'order', 'notes'];

    public function plan(): BelongsTo
    {
        return $this->belongsTo(MealPlan::class, 'meal_plan_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(MealPlanItem::class)->orderBy('order')->orderBy('id');
    }
}
