<?php

namespace App\Support\Tenancy;

use App\Models\Gym;
use Spatie\Permission\PermissionRegistrar;

/**
 * Holds the gym (tenant) the current request/job operates in.
 * Registered as a singleton; set by the `tenant` middleware or explicitly in jobs/tests.
 */
class TenantContext
{
    private ?int $gymId = null;

    private ?Gym $gym = null;

    /** When true, tenant scopes are bypassed (platform super admin with no gym selected, system jobs). */
    private bool $bypass = false;

    public function set(?int $gymId): void
    {
        $this->gymId = $gymId;
        $this->gym = null;
        $this->bypass = false;
        app(PermissionRegistrar::class)->setPermissionsTeamId($gymId);
    }

    public function id(): ?int
    {
        return $this->gymId;
    }

    public function gym(): ?Gym
    {
        if ($this->gymId && ! $this->gym) {
            $this->gym = Gym::find($this->gymId);
        }

        return $this->gym;
    }

    public function has(): bool
    {
        return $this->gymId !== null;
    }

    public function bypass(bool $bypass = true): void
    {
        $this->bypass = $bypass;
    }

    public function isBypassed(): bool
    {
        return $this->bypass;
    }

    /** Run a callback inside a given gym, restoring the previous context afterwards. */
    public function runAs(?int $gymId, callable $callback): mixed
    {
        [$prevId, $prevBypass] = [$this->gymId, $this->bypass];
        $this->set($gymId);
        try {
            return $callback();
        } finally {
            $this->set($prevId);
            $this->bypass = $prevBypass;
        }
    }

    public function clear(): void
    {
        $this->set(null);
    }
}
