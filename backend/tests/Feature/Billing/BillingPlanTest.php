<?php

namespace Tests\Feature\Billing;

use App\Models\MembershipPlan;
use Tests\TestCase;

class BillingPlanTest extends TestCase
{
    use BillingHelpers;

    public function test_admin_can_crud_plans(): void
    {
        $gym = $this->makeGym(['currency' => 'AED']);
        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin);

        $res = $this->postJson('/api/v1/admin/membership-plans', [
            'name' => ['en' => 'Gold', 'ar' => 'ذهبي'],
            'price' => 299.5,
            'billing_interval' => 'month',
            'features' => [['en' => 'Gym access', 'ar' => 'دخول النادي']],
            'included_modules' => ['training'],
        ])->assertCreated()
            ->assertJsonPath('data.currency', 'AED')
            ->assertJsonPath('data.price', 299.5)
            ->assertJsonPath('data.features.0', 'Gym access');
        $id = $res->json('data.id');

        $this->getJson('/api/v1/admin/membership-plans')->assertOk()->assertJsonPath('meta.total', 1);
        $this->putJson("/api/v1/admin/membership-plans/{$id}", ['price' => 350])->assertOk()->assertJsonPath('data.price', 350);
        $this->deleteJson("/api/v1/admin/membership-plans/{$id}")->assertOk();
        $this->getJson('/api/v1/admin/membership-plans')->assertJsonPath('meta.total', 0);
        $this->getJson('/api/v1/admin/membership-plans?archived=1')->assertJsonPath('meta.total', 1);
        $this->postJson("/api/v1/admin/membership-plans/{$id}/restore")->assertOk();
    }

    public function test_plan_validation(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));

        $this->postJson('/api/v1/admin/membership-plans', ['price' => -1, 'billing_interval' => 'fortnight'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'price', 'billing_interval']);
    }

    public function test_unauthenticated_and_forbidden(): void
    {
        $gym = $this->makeGym();
        $this->getJson('/api/v1/admin/membership-plans')->assertStatus(401);
        $this->actingAsUser($this->playerOf($gym));
        $this->getJson('/api/v1/admin/membership-plans')->assertStatus(403);
    }

    public function test_tenant_isolation(): void
    {
        $gymA = $this->makeGym();
        $gymB = $this->makeGym();
        $planB = $this->plan($gymB);
        $this->actingAsUser($this->adminOf($gymA));

        $this->getJson("/api/v1/admin/membership-plans/{$planB->id}")->assertStatus(404);
        $this->putJson("/api/v1/admin/membership-plans/{$planB->id}", ['price' => 1])->assertStatus(404);
        $this->getJson('/api/v1/admin/membership-plans')->assertJsonPath('meta.total', 0);
    }

    public function test_public_plans_by_gym_slug(): void
    {
        $gym = $this->makeGym();
        $this->plan($gym, ['name' => ['en' => 'Public']]);
        $this->plan($gym, ['name' => ['en' => 'Hidden'], 'is_public' => false]);

        $this->getJson('/api/v1/public/membership-plans?gym='.$gym->slug)
            ->assertOk()
            ->assertJsonCount(1, 'data.plans')
            ->assertJsonPath('data.plans.0.name', 'Public');
        $this->getJson('/api/v1/public/membership-plans?gym=nope')->assertStatus(404);
    }

    public function test_reorder(): void
    {
        $gym = $this->makeGym();
        $a = $this->plan($gym);
        $b = $this->plan($gym);
        $this->actingAsUser($this->adminOf($gym));
        $this->postJson('/api/v1/admin/membership-plans/reorder', ['ids' => [$b->id, $a->id]])->assertOk();
        $this->assertSame(0, $this->inGym($gym, fn () => MembershipPlan::find($b->id)->sort_order));
    }
}
