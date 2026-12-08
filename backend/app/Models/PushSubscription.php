<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PushSubscription extends Model
{
    public const TYPES = ['webpush', 'fcm', 'apns'];

    protected $fillable = ['user_id', 'type', 'endpoint', 'endpoint_hash', 'keys', 'device_name', 'user_agent', 'last_used_at'];

    protected $hidden = ['keys', 'endpoint', 'endpoint_hash'];

    protected function casts(): array
    {
        return ['keys' => 'encrypted:array', 'last_used_at' => 'datetime'];
    }

    public static function hashFor(string $type, string $endpoint): string
    {
        return hash('sha256', $type.'|'.$endpoint);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
