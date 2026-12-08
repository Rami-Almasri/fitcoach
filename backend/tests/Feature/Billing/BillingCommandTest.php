<?php

namespace Tests\Feature\Billing;

use App\Models\Membership;
use Tests\TestCase;

class BillingCommandTest extends TestCase
{
    use BillingHelpers;

    public function test_period_end_moves_to_past_due_then_expired_after_grace(): void
    {
        $gym = $this->makeGym();
        settings()->set('membership.grace_days', 3, $gym->id);
        $m = $this->assign($gym, $this->playerOf($gym), $this->plan($gym))['membership'];

        Membership::withoutGymScope()->whereKey($m->id)->update(['current_period_end' => now()->subDay()]);
        $this->artisan('memberships:check')->assertSuccessful();
        $this->assertSame('past_due', Membership::withoutGymScope()->find($m->id)->status);

        $this->artisan('memberships:check')->assertSuccessful();
        $this->assertSame('past_due', Membership::withoutGymScope()->find($m->id)->status, 'still within grace');

        Membership::withoutGymScope()->whereKey($m->id)->update(['current_period_end' => now()->subDays(5)]);
        $this->artisan('memberships:check')->assertSuccessful();
        $this->assertSame('expired', Membership::withoutGymScope()->find($m->id)->status);
    }

    public function test_scheduled_cancellation_and_non_renewing_expiry(): void
    {
        $gym = $this->makeGym();
        $plan = $this->plan($gym);
        $a = $this->assign($gym, $this->playerOf($gym), $plan)['membership'];
        $b = $this->assign($gym, $this->playerOf($gym), $plan, 'manual', ['auto_renew' => false])['membership'];
        Membership::withoutGymScope()->whereKey($a->id)->update(['cancel_at_period_end' => true, 'current_period_end' => now()->subHour()]);
        Membership::withoutGymScope()->whereKey($b->id)->update(['current_period_end' => now()->subHour()]);

        $this->artisan('memberships:check')->assertSuccessful();
        $this->assertSame('cancelled', Membership::withoutGymScope()->find($a->id)->status);
        $this->assertSame('expired', Membership::withoutGymScope()->find($b->id)->status);
    }

    public function test_expiring_notification_sent_once(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $m = $this->assign($gym, $player, $this->plan($gym))['membership'];
        Membership::withoutGymScope()->whereKey($m->id)->update(['current_period_end' => now()->addDays(3)]);

        $this->artisan('memberships:check')->assertSuccessful();
        $first = Membership::withoutGymScope()->find($m->id)->expiring_notified_at;
        $this->assertNotNull($first);
        $this->artisan('memberships:check')->assertSuccessful();
        $this->assertEquals($first->timestamp, Membership::withoutGymScope()->find($m->id)->expiring_notified_at->timestamp);
    }
}
