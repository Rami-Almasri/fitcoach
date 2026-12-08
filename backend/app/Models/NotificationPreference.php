<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Per-user opt-out per event x channel. A missing row means "enabled". */
class NotificationPreference extends Model
{
    public const CHANNELS = ['in_app', 'mail', 'push'];

    protected $fillable = ['user_id', 'event', 'channel', 'enabled'];

    protected function casts(): array
    {
        return ['enabled' => 'boolean'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
