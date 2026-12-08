<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgressionSuggestion extends Model
{
    use BelongsToGym;

    public const STATUSES = ['pending', 'applied', 'dismissed'];

    protected $fillable = [
        'gym_id', 'player_id', 'exercise_id', 'scheduled_workout_id', 'source_workout_log_id', 'program_assignment_id',
        'rule', 'current_weight_kg', 'suggested_weight_kg', 'reason', 'details', 'status', 'reviewed_by', 'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'current_weight_kg' => 'float', 'suggested_weight_kg' => 'float', 'details' => 'array', 'reviewed_at' => 'datetime',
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

    public function scheduledWorkout(): BelongsTo
    {
        return $this->belongsTo(ScheduledWorkout::class);
    }

    public function sourceLog(): BelongsTo
    {
        return $this->belongsTo(WorkoutLog::class, 'source_workout_log_id');
    }
}
