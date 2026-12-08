<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkoutSetLog extends Model
{
    protected $fillable = [
        'exercise_log_id', 'player_id', 'exercise_id', 'set_number', 'set_type', 'reps', 'weight_kg', 'duration_seconds',
        'distance_m', 'rpe', 'rir', 'notes', 'volume_kg', 'estimated_1rm', 'completed_at', 'performed_at', 'is_pr',
    ];

    protected function casts(): array
    {
        return [
            'set_number' => 'integer', 'reps' => 'integer', 'weight_kg' => 'float', 'duration_seconds' => 'integer',
            'distance_m' => 'float', 'rpe' => 'float', 'rir' => 'integer', 'volume_kg' => 'float',
            'estimated_1rm' => 'float', 'completed_at' => 'datetime', 'performed_at' => 'datetime', 'is_pr' => 'boolean',
        ];
    }

    public function exerciseLog(): BelongsTo
    {
        return $this->belongsTo(WorkoutExerciseLog::class, 'exercise_log_id');
    }

    public function exercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class)->withTrashed();
    }

    public function isWarmup(): bool
    {
        return $this->set_type === 'warmup';
    }
}
