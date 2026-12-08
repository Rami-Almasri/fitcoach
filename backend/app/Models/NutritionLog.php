<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NutritionLog extends Model
{
    use BelongsToGym;

    /** Technical meal slots (display labels are translated in the UI). */
    public const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];

    protected $fillable = [
        'gym_id', 'player_id', 'log_date', 'meal_slot', 'food_item_id', 'custom_name', 'quantity', 'serving_unit_id',
        'calories', 'protein_g', 'carbs_g', 'fat_g', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'log_date' => 'date',
            'quantity' => 'float',
            'calories' => 'float',
            'protein_g' => 'float',
            'carbs_g' => 'float',
            'fat_g' => 'float',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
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
