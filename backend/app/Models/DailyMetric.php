<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Generic per-day metric (steps, sleep_minutes, resting_hr...). Wearable integrations write source != manual. */
class DailyMetric extends Model
{
    use BelongsToGym;

    public const METRICS = ['steps', 'sleep_minutes', 'resting_hr', 'active_minutes', 'calories_burned', 'distance_m', 'hrv'];

    protected $fillable = ['gym_id', 'player_id', 'date', 'metric', 'value', 'source'];

    protected function casts(): array
    {
        return ['date' => 'date', 'value' => 'float'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }
}
