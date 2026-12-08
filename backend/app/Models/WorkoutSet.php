<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkoutSet extends Model
{
    public const TYPES = ['warmup', 'working', 'failure', 'dropset', 'amrap', 'backoff'];

    protected $fillable = [
        'workout_exercise_id', 'order', 'set_type', 'reps', 'min_reps', 'max_reps', 'weight_kg', 'min_weight_kg',
        'max_weight_kg', 'percentage_1rm', 'rpe', 'rir', 'rest_seconds', 'tempo', 'duration_seconds', 'distance_m', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'order' => 'integer', 'reps' => 'integer', 'min_reps' => 'integer', 'max_reps' => 'integer',
            'weight_kg' => 'float', 'min_weight_kg' => 'float', 'max_weight_kg' => 'float', 'percentage_1rm' => 'float',
            'rpe' => 'float', 'rir' => 'integer', 'rest_seconds' => 'integer', 'duration_seconds' => 'integer',
            'distance_m' => 'float',
        ];
    }

    public function workoutExercise(): BelongsTo
    {
        return $this->belongsTo(WorkoutExercise::class);
    }
}
