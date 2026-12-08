<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Consent ledger row (append-only: a new acceptance creates a new row; revocation sets revoked_at). */
class Consent extends Model
{
    public const TYPES = ['terms', 'privacy', 'health_data', 'marketing', 'photos'];

    protected $fillable = ['user_id', 'gym_id', 'type', 'version', 'accepted_at', 'ip', 'user_agent', 'revoked_at'];

    protected function casts(): array
    {
        return ['accepted_at' => 'datetime', 'revoked_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }
}
