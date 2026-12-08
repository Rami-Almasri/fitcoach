<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecoveryLog extends Model
{
    use BelongsToGym;

    protected $fillable = [
        'gym_id', 'player_id', 'log_date', 'sleep_hours', 'sleep_quality', 'soreness', 'fatigue', 'stress', 'mood', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'log_date' => 'date', 'sleep_hours' => 'float', 'sleep_quality' => 'integer', 'soreness' => 'integer',
            'fatigue' => 'integer', 'stress' => 'integer', 'mood' => 'integer',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }
}
