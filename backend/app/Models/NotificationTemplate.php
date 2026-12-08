<?php

namespace App\Models;

use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Spatie\Translatable\HasTranslations;

class NotificationTemplate extends Model
{
    use HasTranslations, SharedLibrary;

    public const CHANNELS = ['in_app', 'mail', 'push', 'sms'];

    public array $translatable = ['title', 'body'];

    protected $fillable = ['gym_id', 'event', 'channel', 'title', 'body', 'variables', 'action_url', 'is_active'];

    protected function casts(): array
    {
        return ['variables' => 'array', 'is_active' => 'boolean'];
    }
}
