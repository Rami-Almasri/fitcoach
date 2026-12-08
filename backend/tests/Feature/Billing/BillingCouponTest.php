<?php

namespace Tests\Feature\Billing;

use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\Gym;
use Tests\TestCase;

class BillingCouponTest extends TestCase
{
    use BillingHelpers;

    private function coupon(Gym $gym, array $attrs = []): Coupon
    {
        return $this->inGym($gym, fn () => Coupon::create($attrs + ['code' => 'save10', 'type' => 'percent', 'value' => 10, 'is_active' => true]));
    }

    public function test_valid_coupon_returns_breakdown_case_insensitive(): void
    {
        $gym = $this->makeGym();
        $plan = $this->plan($gym, ['price' => 200]);
        $this->coupon($gym);
        $this->actingAsUser($this->playerOf($gym));

        $this->postJson('/api/v1/coupons/validate', ['code' => 'SaVe10', 'plan_id' => $plan->id])->assertOk()
            ->assertJsonPath('data.valid', true)->assertJsonPath('data.discount', 20)->assertJsonPath('data.total', 180);
    }

    public function test_expired_and_not_started(): void
    {
        $gym = $this->makeGym();
        $plan = $this->plan($gym);
        $this->coupon($gym, ['code' => 'OLD', 'expires_at' => now()->subDay()]);
        $this->coupon($gym, ['code' => 'SOON', 'starts_at' => now()->addDay()]);
        $this->actingAsUser($this->playerOf($gym));

        $this->postJson('/api/v1/coupons/validate', ['code' => 'OLD', 'plan_id' => $plan->id])->assertStatus(422)->assertJsonValidationErrors('code');
        $this->postJson('/api/v1/coupons/validate', ['code' => 'SOON', 'plan_id' => $plan->id])->assertStatus(422);
        $this->postJson('/api/v1/coupons/validate', ['code' => 'NOPE', 'plan_id' => $plan->id])->assertStatus(422);
    }

    public function test_usage_limit_and_per_user_limit_count_only_paid(): void
    {
        $gym = $this->makeGym();
        $plan = $this->plan($gym);
        $coupon = $this->coupon($gym, ['code' => 'ONCE', 'per_user_limit' => 1, 'usage_limit' => 2]);
        $p1 = $this->playerOf($gym);

        // Pending (unpaid) checkout does not count a redemption.
        $this->assign($gym, $p1, $plan, 'pending', ['coupon_code' => 'once']);
        $this->assertSame(0, CouponRedemption::withoutGymScope()->count());

        $this->assign($gym, $this->playerOf($gym), $plan, 'manual', ['coupon_code' => 'ONCE']);
        $this->assertSame(1, CouponRedemption::withoutGymScope()->count());

        $p3 = $this->playerOf($gym);
        $this->assign($gym, $p3, $plan, 'manual', ['coupon_code' => 'ONCE']);
        $this->assertSame(2, $this->inGym($gym, fn () => $coupon->fresh()->times_redeemed));

        // per-user: p3 already used it; usage limit reached for everyone else.
        $this->actingAsUser($p3);
        $this->postJson('/api/v1/coupons/validate', ['code' => 'ONCE', 'plan_id' => $plan->id])->assertStatus(422);
        $this->actingAsUser($this->playerOf($gym));
        $this->postJson('/api/v1/coupons/validate', ['code' => 'ONCE', 'plan_id' => $plan->id])->assertStatus(422)
            ->assertJsonPath('errors.code.0', __('billing.coupon.usage_limit'));
    }

    public function test_plan_restriction(): void
    {
        $gym = $this->makeGym();
        $allowed = $this->plan($gym);
        $other = $this->plan($gym);
        $this->coupon($gym, ['code' => 'ONLY', 'applicable_plan_ids' => [$allowed->id]]);
        $this->actingAsUser($this->playerOf($gym));

        $this->postJson('/api/v1/coupons/validate', ['code' => 'ONLY', 'plan_id' => $allowed->id])->assertOk();
        $this->postJson('/api/v1/coupons/validate', ['code' => 'ONLY', 'plan_id' => $other->id])->assertStatus(422)
            ->assertJsonPath('errors.code.0', __('billing.coupon.plan'));
    }

    public function test_admin_coupon_crud_unique_per_gym(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));
        $this->postJson('/api/v1/admin/coupons', ['code' => 'summer', 'type' => 'percent', 'value' => 15])->assertCreated()->assertJsonPath('data.code', 'SUMMER');
        $this->postJson('/api/v1/admin/coupons', ['code' => 'SUMMER', 'type' => 'fixed', 'value' => 5])->assertStatus(422)->assertJsonValidationErrors('code');
        $this->postJson('/api/v1/admin/coupons', ['code' => 'BIG', 'type' => 'percent', 'value' => 150])->assertStatus(422)->assertJsonValidationErrors('value');
    }
}
