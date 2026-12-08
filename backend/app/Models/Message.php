<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/** Message body is PLAIN TEXT. It is never rendered as HTML by the API; clients must render it as text. */
class Message extends Model
{
    use BelongsToGym, SoftDeletes;

    public const TYPES = ['text', 'image', 'file', 'system'];

    public const MAX_BODY = 5000;

    public const MAX_ATTACHMENTS = 5;

    protected $fillable = ['gym_id', 'conversation_id', 'sender_id', 'body', 'type', 'edited_at'];

    protected function casts(): array
    {
        return ['edited_at' => 'datetime'];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id')->withTrashed();
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(MessageAttachment::class)->orderBy('sort_order');
    }
}
