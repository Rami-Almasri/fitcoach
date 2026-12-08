<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChallengeParticipant extends Model
{
    use BelongsToGym;

    protected $fillable = ['gym_id', 'challenge_id', 'player_id', 'progress', 'completed_at', 'rank', 'joined_at', 'invited_at'];

    protected function casts(): array
    {
        return [
            'progress' => 'decimal:2',
            'completed_at' => 'datetime',
            'joined_at' => 'datetime',
            'invited_at' => 'datetime',
            'rank' => 'integer',
        ];
    }

    public function challenge(): BelongsTo
    {
        return $this->belongsTo(Challenge::class)->withTrashed();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class)->withTrashed();
    }
}
