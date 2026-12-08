<?php

namespace Tests\Concerns;

use App\Models\Coach;
use App\Models\Gym;
use App\Models\Player;
use App\Models\User;
use App\Services\Gyms\GymProvisioningService;
use App\Support\Tenancy\TenantContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\PlatformSeeder;
use Database\Seeders\RoleTemplateSeeder;
use Laravel\Sanctum\Sanctum;

/**
 * Helpers for multi-tenant feature tests. Call $this->seedPlatform() in setUp (done by TestCase).
 */
trait CreatesTenantUsers
{
    protected function seedPlatform(): void
    {
        $this->seed([PlatformSeeder::class, PermissionSeeder::class, RoleTemplateSeeder::class]);
    }

    protected function makeGym(array $attrs = []): Gym
    {
        $gym = Gym::factory()->create($attrs);
        app(GymProvisioningService::class)->cloneRoleTemplates($gym);

        return $gym;
    }

    protected function userWithRole(Gym $gym, string $role, array $attrs = []): User
    {
        return app(TenantContext::class)->runAs($gym->id, function () use ($gym, $role, $attrs) {
            $user = User::factory()->create(['gym_id' => $gym->id] + $attrs);
            $user->assignRole($role);

            return $user;
        });
    }

    protected function adminOf(Gym $gym): User
    {
        return $this->userWithRole($gym, 'Gym Owner');
    }

    protected function coachOf(Gym $gym): User
    {
        $user = $this->userWithRole($gym, 'Coach');
        Coach::factory()->create(['gym_id' => $gym->id, 'user_id' => $user->id]);

        return $this->inGym($gym, fn () => $user->load('coach'));
    }

    protected function playerOf(Gym $gym, ?User $coachUser = null): User
    {
        $user = $this->userWithRole($gym, 'Player');
        Player::factory()->create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'coach_id' => $coachUser ? $this->inGym($gym, fn () => $coachUser->loadMissing('coach')->coach?->id) : null,
        ]);

        return $this->inGym($gym, fn () => $user->load('player'));
    }

    protected function superAdmin(): User
    {
        return User::factory()->superAdmin()->create();
    }

    /** Authenticate as $user for subsequent requests (tenant is resolved by middleware). */
    protected function actingAsUser(User $user): static
    {
        app(TenantContext::class)->clear();
        Sanctum::actingAs($user, ['*']);

        return $this;
    }

    /** Run code inside a gym's tenant context (e.g. to create fixtures with factories). */
    protected function inGym(Gym $gym, callable $callback): mixed
    {
        return app(TenantContext::class)->runAs($gym->id, $callback);
    }
}
