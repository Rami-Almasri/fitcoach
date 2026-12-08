<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlayerBadge extends Model
{
    use BelongsToGym;

    protected $fillable = ['gym_id', 'player_id', 'badge_id', 'awarded_at'];

    protected function casts(): array
    {
        return ['awarded_at' => 'datetime'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class)->withTrashed();
    }

    public function badge(): BelongsTo
    {
        return $this->belongsTo(Badge::class)->withoutGlobalScope('gym')->withTrashed();
    }
}
