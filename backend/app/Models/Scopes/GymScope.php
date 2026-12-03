<?php

namespace App\Models\Scopes;

use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

/**
 * Restricts tenant-owned models to the current gym.
 * With $shared = true, platform-wide rows (gym_id NULL) are also visible.
 * If no tenant is set and the context is not bypassed, NO rows are returned (fail closed).
 */
class GymScope implements Scope
{
    public function __construct(private bool $shared = false)
    {
    }

    public function apply(Builder $builder, Model $model): void
    {
        $tenant = app(TenantContext::class);
        $column = $model->qualifyColumn('gym_id');

        if ($tenant->isBypassed()) {
            return;
        }

        if (! $tenant->has()) {
            if ($this->shared) {
                $builder->whereNull($column);
            } else {
                $builder->whereRaw('1 = 0');
            }

            return;
        }

        if ($this->shared) {
            $builder->where(fn (Builder $q) => $q->whereNull($column)->orWhere($column, $tenant->id()));
        } else {
            $builder->where($column, $tenant->id());
        }
    }
}
