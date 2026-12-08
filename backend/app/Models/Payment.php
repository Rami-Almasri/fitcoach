<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class Payment extends Model
{
    use Auditable, BelongsToGym;

    public const STATUSES = ['pending', 'succeeded', 'failed', 'refunded', 'partially_refunded', 'cancelled'];

    /** Statuses that count as money received (before refunds). */
    public const COLLECTED = ['succeeded', 'refunded', 'partially_refunded'];

    protected $fillable = [
        'gym_id', 'player_id', 'payable_type', 'payable_id', 'invoice_id', 'amount', 'currency', 'status', 'provider',
        'provider_payment_id', 'method', 'paid_at', 'failure_reason', 'refunded_amount', 'idempotency_key', 'meta',
        'recorded_by',
    ];

    protected $auditExclude = ['idempotency_key'];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'refunded_amount' => 'decimal:2',
            'paid_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class)->withTrashed();
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class)->withTrashed();
    }

    public function payable(): MorphTo
    {
        return $this->morphTo();
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by')->withTrashed();
    }

    public function refundable(): float
    {
        if (! in_array($this->status, ['succeeded', 'partially_refunded'], true)) {
            return 0.0;
        }

        return round(max(0, (float) $this->amount - (float) $this->refunded_amount), 2);
    }
}
