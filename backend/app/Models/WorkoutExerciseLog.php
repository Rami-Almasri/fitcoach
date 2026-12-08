<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkoutExerciseLog extends Model
{
    protected $fillable = [
        'workout_log_id', 'exercise_id', 'workout_exercise_id', 'substituted_from_exercise_id', 'order', 'skipped', 'notes',
    ];

    protected function casts(): array
    {
        return ['skipped' => 'boolean', 'order' => 'integer'];
    }

    public function workoutLog(): BelongsTo
    {
        return $this->belongsTo(WorkoutLog::class);
    }

    public function exercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class)->withTrashed();
    }

    public function substitutedFrom(): BelongsTo
    {
        return $this->belongsTo(Exercise::class, 'substituted_from_exercise_id')->withTrashed();
    }

    public function workoutExercise(): BelongsTo
    {
        return $this->belongsTo(WorkoutExercise::class);
    }

    public function setLogs(): HasMany
    {
        return $this->hasMany(WorkoutSetLog::class, 'exercise_log_id')->orderBy('set_number');
    }
}
