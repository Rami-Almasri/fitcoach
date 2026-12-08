<?php

namespace Tests\Feature\Billing;

use App\Models\PlatformPlan;
use App\Services\Billing\PlanLimitService;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class BillingPlatformTest extends TestCase
{
    public function test_super_admin_manages_platform_plans_and_gym_subscription_limits(): void
    {
        $gym = $this->makeGym();
        $this->playerOf($gym);
        $this->actingAsUser($this->superAdmin());

        $planId = $this->postJson('/api/v1/admin/platform-plans', [
            'slug' => 'tiny', 'name' => ['en' => 'Tiny'], 'price' => 10, 'interval' => 'month',
            'max_players' => 1, 'max_coaches' => 1, 'included_modules' => ['training', 'payments'],
        ])->assertCreated()->json('data.id');

        $this->putJson("/api/v1/admin/gyms/{$gym->id}/subscription", ['platform_plan_id' => $planId])->assertOk()
            ->assertJsonPath('data.subscription.status', 'active')
            ->assertJsonPath('data.limits.players.remaining', 0);

        $this->assertTrue(features()->enabled('training', $gym->id));
        $this->assertFalse(features()->enabled('nutrition', $gym->id));

        $limits = app(PlanLimitService::class);
        $this->assertTrue($limits->canAdd($gym, 'coaches'));
        $this->expectException(ValidationException::class);
        $limits->assertCanAdd($gym, 'players');
    }

    public function test_gym_admin_cannot_manage_platform_plans(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));
        $this->getJson('/api/v1/admin/platform-plans')->assertStatus(403);
        $this->postJson('/api/v1/admin/platform-plans', ['slug' => 'x', 'name' => 'X', 'price' => 1, 'interval' => 'month'])->assertStatus(403);
        $this->assertSame(0, PlatformPlan::count());
    }
}
