<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerGoal extends Model
{
    protected $fillable = [
        'player_id', 'training_goal_id', 'title', 'is_primary', 'target_weight_kg', 'target_body_fat',
        'target_exercise_id', 'target_value', 'target_unit', 'target_date', 'status', 'achieved_at', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'is_primary' => 'boolean',
            'target_date' => 'date',
            'achieved_at' => 'datetime',
            'target_weight_kg' => 'float',
            'target_body_fat' => 'float',
            'target_value' => 'float',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function trainingGoal(): BelongsTo
    {
        return $this->belongsTo(TrainingGoal::class);
    }
}
