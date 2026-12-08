<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PersonalRecord extends Model
{
    use BelongsToGym;

    public const TYPES = ['max_weight', 'max_reps', 'estimated_1rm', 'max_volume', 'max_distance', 'max_duration'];

    protected $fillable = [
        'gym_id', 'player_id', 'exercise_id', 'workout_log_id', 'workout_set_log_id', 'type', 'value', 'unit', 'reps',
        'weight_kg', 'previous_value', 'achieved_at',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'float', 'previous_value' => 'float', 'weight_kg' => 'float', 'reps' => 'integer',
            'achieved_at' => 'datetime',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function exercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class)->withTrashed();
    }

    public function workoutLog(): BelongsTo
    {
        return $this->belongsTo(WorkoutLog::class);
    }

    public function setLog(): BelongsTo
    {
        return $this->belongsTo(WorkoutSetLog::class, 'workout_set_log_id');
    }
}
