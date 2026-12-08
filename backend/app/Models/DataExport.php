<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\URL;

/** A user's personal data export (GDPR-style). Files live on a private disk; downloads use signed URLs. */
class DataExport extends Model
{
    public const STATUSES = ['pending', 'processing', 'ready', 'failed', 'expired'];

    /** Lifetime of a signed download link. */
    public const LINK_TTL_HOURS = 24;

    protected $fillable = ['uuid', 'user_id', 'gym_id', 'status', 'format', 'disk', 'path', 'size', 'error', 'completed_at', 'expires_at'];

    protected $hidden = ['path', 'disk'];

    protected function casts(): array
    {
        return ['completed_at' => 'datetime', 'expires_at' => 'datetime', 'size' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function isDownloadable(): bool
    {
        return $this->status === 'ready' && $this->path && (! $this->expires_at || $this->expires_at->isFuture());
    }

    public function downloadUrl(): ?string
    {
        if (! $this->isDownloadable()) {
            return null;
        }
        $expires = now()->addHours(self::LINK_TTL_HOURS);
        if ($this->expires_at && $this->expires_at->lt($expires)) {
            $expires = $this->expires_at;
        }

        return URL::temporarySignedRoute('privacy.exports.download', $expires, ['export' => $this->uuid]);
    }
}
