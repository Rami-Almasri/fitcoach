<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProgramAssignment extends Model
{
    use Auditable, BelongsToGym;

    public const STATUSES = ['active', 'paused', 'completed', 'cancelled', 'replaced'];

    protected $fillable = [
        'gym_id', 'program_id', 'player_id', 'assigned_by', 'start_date', 'end_date', 'timezone', 'status',
        'paused_at', 'paused_on', 'resumed_at', 'total_paused_days', 'replaced_by_id', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date', 'end_date' => 'date', 'paused_at' => 'datetime', 'paused_on' => 'date',
            'resumed_at' => 'datetime', 'total_paused_days' => 'integer',
        ];
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(Program::class)->withTrashed();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function assigner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by')->withTrashed();
    }

    public function scheduledWorkouts(): HasMany
    {
        return $this->hasMany(ScheduledWorkout::class)->orderBy('scheduled_date')->orderBy('order');
    }

    public function isOpen(): bool
    {
        return in_array($this->status, ['active', 'paused'], true);
    }
}
