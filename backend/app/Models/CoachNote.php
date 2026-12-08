<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Private staff note about a player. Visible to staff with `notes.manage` only — never to the player.
 */
class CoachNote extends Model
{
    use Auditable, BelongsToGym, SoftDeletes;

    protected $fillable = ['gym_id', 'player_id', 'author_id', 'notable_type', 'notable_id', 'body', 'is_pinned'];

    /** Note bodies are private: never copy them into audit logs. */
    protected $auditExclude = ['body'];

    protected function casts(): array
    {
        return ['is_pinned' => 'boolean'];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id')->withTrashed();
    }

    public function notable(): MorphTo
    {
        return $this->morphTo();
    }
}
