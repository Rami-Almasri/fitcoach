<?php

namespace App\Models\Concerns;

use App\Models\Gym;
use App\Models\Scopes\GymScope;
use App\Models\User;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Library content shared across tenants. gym_id NULL = platform-wide (managed by super admins),
 * otherwise gym-specific (managed by that gym's admins). Each gym sees platform rows + its own rows.
 */
trait SharedLibrary
{
    public static function bootSharedLibrary(): void
    {
        static::addGlobalScope('gym', new GymScope(shared: true));

        static::creating(function ($model) {
            if (! array_key_exists('gym_id', $model->getAttributes()) && ($gymId = app(TenantContext::class)->id())) {
                $model->gym_id = $gymId;
            }
        });
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class);
    }

    public function isGlobal(): bool
    {
        return $this->gym_id === null;
    }

    public function isEditableBy(User $user): bool
    {
        if ($user->is_super_admin) {
            return true;
        }

        return $this->gym_id !== null && $this->gym_id === app(TenantContext::class)->id();
    }

    public static function withoutGymScope(): Builder
    {
        return static::withoutGlobalScope('gym');
    }
}
