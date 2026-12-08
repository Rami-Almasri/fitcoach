<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ScheduledWorkout extends Model
{
    use BelongsToGym;

    public const STATUSES = ['scheduled', 'completed', 'partial', 'missed', 'skipped', 'cancelled'];

    /** Statuses that count as "assigned" for compliance once due. */
    public const COUNTABLE = ['scheduled', 'completed', 'partial', 'missed', 'skipped'];

    protected $fillable = [
        'gym_id', 'player_id', 'program_assignment_id', 'program_day_id', 'workout_id', 'source_workout_id',
        'assigned_by', 'scheduled_date', 'week_number', 'day_number', 'order', 'status', 'completed_workout_log_id', 'notes',
    ];

    protected function casts(): array
    {
        return ['scheduled_date' => 'date', 'week_number' => 'integer', 'day_number' => 'integer', 'order' => 'integer'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function assignment(): BelongsTo
    {
        return $this->belongsTo(ProgramAssignment::class, 'program_assignment_id');
    }

    public function workout(): BelongsTo
    {
        return $this->belongsTo(Workout::class)->withTrashed();
    }

    public function completedLog(): BelongsTo
    {
        return $this->belongsTo(WorkoutLog::class, 'completed_workout_log_id');
    }

    public function logs(): HasMany
    {
        return $this->hasMany(WorkoutLog::class);
    }

    /** Excludes cancelled rows and rows of paused assignments. */
    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('scheduled_workouts.status', '!=', 'cancelled')
            ->where(fn ($q) => $q->whereNull('scheduled_workouts.program_assignment_id')
                ->orWhereHas('assignment', fn ($a) => $a->where('status', '!=', 'paused')));
    }
}
