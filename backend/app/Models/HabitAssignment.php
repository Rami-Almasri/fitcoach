<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class HabitAssignment extends Model
{
    use BelongsToGym;

    protected $fillable = ['gym_id', 'habit_id', 'player_id', 'target_override', 'start_date', 'end_date', 'active', 'assigned_by'];

    protected function casts(): array
    {
        return ['target_override' => 'float', 'start_date' => 'date', 'end_date' => 'date', 'active' => 'boolean'];
    }

    public function habit(): BelongsTo
    {
        return $this->belongsTo(Habit::class)->withTrashed();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(HabitLog::class);
    }

    public function target(): ?float
    {
        return $this->target_override ?? $this->habit?->target_value;
    }

    /** Is the (local) date within start/end? Compared as Y-m-d strings to stay timezone-neutral. */
    public function coversDate(CarbonInterface $date): bool
    {
        $d = $date->toDateString();

        return $d >= $this->start_date->toDateString() && (! $this->end_date || $d <= $this->end_date->toDateString());
    }

    /** Is the habit due on the given (local) date? Requires the habit relation loaded. */
    public function isScheduledOn(CarbonInterface $date): bool
    {
        if (! $this->coversDate($date)) {
            return false;
        }
        $habit = $this->habit;
        if ($habit && $habit->frequency === 'specific_days') {
            return in_array($date->dayOfWeek, array_map('intval', $habit->days ?? []), true);
        }

        return true; // daily, weekly (weekly habits can be logged any day; streaks are week-based)
    }
}
