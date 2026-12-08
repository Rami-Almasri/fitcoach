<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Inbound provider webhook (platform-level, not tenant scoped: the gym is resolved from the payload). */
class WebhookEvent extends Model
{
    public const STATUSES = ['received', 'processed', 'failed', 'ignored'];

    protected $fillable = ['provider', 'event_id', 'type', 'payload_hash', 'payload', 'gym_id', 'status', 'attempts', 'processed_at', 'error'];

    protected function casts(): array
    {
        return ['payload' => 'array', 'processed_at' => 'datetime', 'attempts' => 'integer'];
    }
}
