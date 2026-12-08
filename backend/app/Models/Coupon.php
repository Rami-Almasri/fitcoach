<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class Coupon extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const TYPES = ['percent', 'fixed'];

    public array $translatable = ['description'];

    protected $fillable = [
        'gym_id', 'code', 'description', 'type', 'value', 'currency', 'starts_at', 'expires_at', 'usage_limit',
        'per_user_limit', 'times_redeemed', 'applicable_plan_ids', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'decimal:2',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
            'usage_limit' => 'integer',
            'per_user_limit' => 'integer',
            'times_redeemed' => 'integer',
            'applicable_plan_ids' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /** Codes are case-insensitive: always stored upper-case. */
    public function setCodeAttribute(?string $value): void
    {
        $this->attributes['code'] = $value === null ? null : strtoupper(trim($value));
    }

    public function redemptions(): HasMany
    {
        return $this->hasMany(CouponRedemption::class);
    }

    public function appliesToPlan(?int $planId): bool
    {
        $ids = array_map('intval', $this->applicable_plan_ids ?? []);

        return empty($ids) || ($planId !== null && in_array($planId, $ids, true));
    }
}
