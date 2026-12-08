<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkoutLog extends Model
{
    use BelongsToGym;

    public const STATUSES = ['in_progress', 'completed', 'abandoned'];

    protected $fillable = [
        'gym_id', 'player_id', 'scheduled_workout_id', 'workout_id', 'started_at', 'completed_at', 'status',
        'duration_seconds', 'total_volume_kg', 'total_sets', 'total_reps', 'rpe_session', 'notes', 'idempotency_key',
        'client_started_at', 'client_completed_at',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime', 'completed_at' => 'datetime', 'client_started_at' => 'datetime',
            'client_completed_at' => 'datetime', 'total_volume_kg' => 'float', 'total_sets' => 'integer',
            'total_reps' => 'integer', 'duration_seconds' => 'integer', 'rpe_session' => 'float',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function scheduledWorkout(): BelongsTo
    {
        return $this->belongsTo(ScheduledWorkout::class);
    }

    public function workout(): BelongsTo
    {
        return $this->belongsTo(Workout::class)->withTrashed();
    }

    public function exerciseLogs(): HasMany
    {
        return $this->hasMany(WorkoutExerciseLog::class)->orderBy('order');
    }

    public function personalRecords(): HasMany
    {
        return $this->hasMany(PersonalRecord::class);
    }

    public function isInProgress(): bool
    {
        return $this->status === 'in_progress';
    }
}
