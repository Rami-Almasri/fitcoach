<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Immutable points/XP ledger row. source_type is a technical key (workout_log, personal_record, check_in,
 * habit_log, challenge, daily_login, badge, manual) — not a morph alias, so other modules' models are optional.
 */
class PointsTransaction extends Model
{
    use BelongsToGym;

    public const UPDATED_AT = null;

    protected $fillable = ['gym_id', 'player_id', 'points', 'xp', 'event_key', 'source_type', 'source_id', 'rule_id', 'reason', 'created_by'];

    protected function casts(): array
    {
        return ['points' => 'integer', 'xp' => 'integer', 'source_id' => 'integer'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class)->withTrashed();
    }

    public function rule(): BelongsTo
    {
        return $this->belongsTo(PointRule::class, 'rule_id');
    }
}
