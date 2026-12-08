<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** AI-generated suggestion awaiting human review. Drafts are NEVER applied automatically. */
class AiDraft extends Model
{
    use BelongsToGym;

    public const TYPES = ['workout_draft', 'progress_summary', 'exercise_alternatives', 'player_insight'];

    public const STATUSES = ['pending', 'ready', 'failed', 'accepted', 'discarded'];

    protected $fillable = [
        'gym_id', 'user_id', 'player_id', 'type', 'input', 'output', 'status', 'provider', 'model', 'tokens', 'error',
        'reviewed_by', 'reviewed_at',
    ];

    protected function casts(): array
    {
        return ['input' => 'array', 'output' => 'array', 'tokens' => 'integer', 'reviewed_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }
}
