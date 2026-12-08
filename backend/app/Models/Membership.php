<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Membership extends Model
{
    use Auditable, BelongsToGym, SoftDeletes;

    public const STATUSES = ['pending', 'trial', 'active', 'paused', 'past_due', 'cancelled', 'expired'];

    /** Allowed status transitions (state machine). */
    public const TRANSITIONS = [
        'pending' => ['active', 'trial', 'cancelled'],
        'trial' => ['active', 'past_due', 'cancelled', 'expired', 'paused'],
        'active' => ['active', 'paused', 'past_due', 'cancelled', 'expired'],
        'paused' => ['active', 'cancelled', 'expired'],
        'past_due' => ['active', 'cancelled', 'expired'],
        'expired' => ['active'],
        'cancelled' => [],
    ];

    /** Statuses considered a "current" membership. */
    public const LIVE = ['trial', 'active', 'past_due', 'paused'];

    protected $fillable = [
        'gym_id', 'player_id', 'plan_id', 'status', 'starts_at', 'ends_at', 'trial_ends_at', 'current_period_start',
        'current_period_end', 'cancel_at_period_end', 'cancelled_at', 'cancellation_reason', 'paused_at', 'resume_at',
        'past_due_at', 'expiring_notified_at', 'price', 'currency', 'coupon_id', 'provider', 'provider_subscription_id',
        'auto_renew', 'notes', 'created_by',
    ];

    protected $auditExclude = ['expiring_notified_at'];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'trial_ends_at' => 'datetime',
            'current_period_start' => 'datetime',
            'current_period_end' => 'datetime',
            'cancelled_at' => 'datetime',
            'paused_at' => 'datetime',
            'resume_at' => 'datetime',
            'past_due_at' => 'datetime',
            'expiring_notified_at' => 'datetime',
            'cancel_at_period_end' => 'boolean',
            'auto_renew' => 'boolean',
            'price' => 'decimal:2',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class)->withTrashed();
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(MembershipPlan::class, 'plan_id')->withTrashed();
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class)->withTrashed();
    }

    public function events(): HasMany
    {
        return $this->hasMany(MembershipEvent::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /**
     * Memberships whose access ends within $days and that will NOT renew automatically through a provider
     * (manual-provider memberships always need a staff-recorded renewal payment).
     */
    public function scopeExpiringWithin($query, int $days)
    {
        return $query->whereIn('status', ['active', 'trial'])
            ->whereNotNull('current_period_end')
            ->whereBetween('current_period_end', [now(), now()->addDays($days)->endOfDay()])
            ->where(fn ($q) => $q->where('auto_renew', false)->orWhere('provider', 'manual'));
    }

    public function canTransitionTo(string $status): bool
    {
        return in_array($status, self::TRANSITIONS[$this->status] ?? [], true);
    }

    public function isLive(): bool
    {
        return in_array($this->status, self::LIVE, true);
    }

    public function daysRemaining(): ?int
    {
        if (! $this->current_period_end) {
            return null;
        }

        return max(0, (int) now()->startOfDay()->diffInDays($this->current_period_end->copy()->startOfDay(), false));
    }
}
