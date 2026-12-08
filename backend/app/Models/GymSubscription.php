<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A gym's SaaS subscription to a platform plan (managed by platform super admins). */
class GymSubscription extends Model
{
    use Auditable;

    public const STATUSES = ['trial', 'active', 'past_due', 'cancelled', 'expired'];

    protected $fillable = [
        'gym_id', 'platform_plan_id', 'status', 'trial_ends_at', 'current_period_start', 'current_period_end',
        'cancelled_at', 'provider', 'provider_customer_id', 'provider_subscription_id', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'trial_ends_at' => 'datetime',
            'current_period_start' => 'datetime',
            'current_period_end' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class)->withTrashed();
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(PlatformPlan::class, 'platform_plan_id')->withTrashed();
    }

    public function enforcesLimits(): bool
    {
        return in_array($this->status, ['trial', 'active', 'past_due'], true);
    }
}
