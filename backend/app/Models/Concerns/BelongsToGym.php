<?php

namespace App\Models\Concerns;

use App\Models\Gym;
use App\Models\Scopes\GymScope;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Tenant-owned model: every row belongs to exactly one gym.
 */
trait BelongsToGym
{
    public static function bootBelongsToGym(): void
    {
        static::addGlobalScope('gym', new GymScope(shared: false));

        static::creating(function ($model) {
            if (empty($model->gym_id) && ($gymId = app(TenantContext::class)->id())) {
                $model->gym_id = $gymId;
            }
        });
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class);
    }

    public static function withoutGymScope(): Builder
    {
        return static::withoutGlobalScope('gym');
    }
}
