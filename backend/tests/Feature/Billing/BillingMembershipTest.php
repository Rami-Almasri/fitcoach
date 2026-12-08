<?php

namespace Tests\Feature\Billing;

use App\Events\MembershipActivated;
use App\Events\PaymentCompleted;
use App\Models\Membership;
use App\Models\Payment;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class BillingMembershipTest extends TestCase
{
    use BillingHelpers;

    public function test_admin_assigns_with_manual_payment_activates_membership(): void
    {
        Event::fake([MembershipActivated::class, PaymentCompleted::class]);
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $this->actingAsUser($this->adminOf($gym));

        $res = $this->postJson('/api/v1/admin/memberships', [
            'player_id' => $player->player->id, 'plan_id' => $plan->id, 'payment_mode' => 'manual', 'method' => 'cash',
        ])->assertCreated()
            ->assertJsonPath('data.membership.status', 'active')
            ->assertJsonPath('data.invoice.status', 'paid')
            ->assertJsonPath('data.payment.amount', 100);
        $this->assertNotNull($res->json('data.membership.current_period_end'));
        Event::assertDispatched(MembershipActivated::class);
        Event::assertDispatched(PaymentCompleted::class);
    }

    public function test_pending_membership_activates_only_after_staff_payment(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $result = $this->assign($gym, $player, $plan, 'pending');
        $this->assertSame('pending', $result['membership']->status);

        $this->actingAsUser($this->adminOf($gym));
        $this->postJson("/api/v1/admin/invoices/{$result['invoice']->id}/payments", ['method' => 'bank_transfer'])
            ->assertCreated();
        $this->assertSame('active', $this->inGym($gym, fn () => Membership::find($result['membership']->id)->status));
    }

    public function test_lifecycle_and_invalid_transitions(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $id = $this->assign($gym, $player, $plan)['membership']->id;
        $this->actingAsUser($this->adminOf($gym));

        $this->postJson("/api/v1/admin/memberships/{$id}/resume")->assertStatus(422)->assertJsonValidationErrors('status');
        $this->postJson("/api/v1/admin/memberships/{$id}/pause", ['reason' => 'travel'])->assertOk()->assertJsonPath('data.status', 'paused');
        $this->postJson("/api/v1/admin/memberships/{$id}/extend", ['days' => 5])->assertOk();
        $this->postJson("/api/v1/admin/memberships/{$id}/resume")->assertOk()->assertJsonPath('data.status', 'active');
        $this->postJson("/api/v1/admin/memberships/{$id}/cancel", ['immediately' => false])->assertOk()
            ->assertJsonPath('data.cancel_at_period_end', true)->assertJsonPath('data.status', 'active');
        $this->postJson("/api/v1/admin/memberships/{$id}/cancel", ['immediately' => true])->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->postJson("/api/v1/admin/memberships/{$id}/pause")->assertStatus(422);
        $this->postJson("/api/v1/admin/memberships/{$id}/renew", ['payment_mode' => 'manual'])->assertStatus(422);

        $events = $this->getJson("/api/v1/admin/memberships/{$id}")->assertOk()->json('data.events');
        $this->assertContains('paused', array_column($events, 'type'));
    }

    public function test_renew_and_change_plan(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $other = $this->plan($gym, ['price' => 200]);
        $m = $this->assign($gym, $player, $plan)['membership'];
        $this->actingAsUser($this->adminOf($gym));

        $end = $m->current_period_end;
        $this->postJson("/api/v1/admin/memberships/{$m->id}/renew", ['payment_mode' => 'manual'])->assertOk();
        $this->assertTrue($this->inGym($gym, fn () => Membership::find($m->id)->current_period_end->gt($end)));
        $this->postJson("/api/v1/admin/memberships/{$m->id}/change-plan", ['plan_id' => $other->id])->assertOk()
            ->assertJsonPath('data.plan_id', $other->id)->assertJsonPath('data.price', 200);
    }

    public function test_list_filters_and_search(): void
    {
        $gym = $this->makeGym();
        $p1 = $this->playerOf($gym);
        $p2 = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $this->assign($gym, $p1, $plan);
        $this->assign($gym, $p2, $plan, 'pending');
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson('/api/v1/admin/memberships?filter[status]=active')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/admin/memberships?search='.urlencode($p2->email))->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/admin/memberships?expiring_within=40')->assertJsonPath('meta.total', 1);
    }

    public function test_player_membership_page_and_self_cancel(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $plan = $this->plan($gym, ['self_cancel_allowed' => false]);
        $this->assign($gym, $player, $plan);
        $this->actingAsUser($player);

        $this->getJson('/api/v1/player/membership')->assertOk()
            ->assertJsonPath('data.current.status', 'active')
            ->assertJsonPath('data.can_self_cancel', false)
            ->assertJsonCount(1, 'data.payments')
            ->assertJsonCount(1, 'data.invoices');
        $this->postJson('/api/v1/player/membership/cancel')->assertStatus(403);

        $plan->forceFill(['self_cancel_allowed' => true])->save();
        $this->postJson('/api/v1/player/membership/cancel', ['reason' => 'moving'])->assertOk()->assertJsonPath('data.cancel_at_period_end', true);
    }

    public function test_player_checkout_manual_returns_instructions_and_stays_pending(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $this->actingAsUser($player);

        $this->postJson('/api/v1/player/checkout', ['plan_id' => $plan->id])->assertCreated()
            ->assertJsonPath('data.membership.status', 'pending')
            ->assertJsonPath('data.checkout.type', 'instructions')
            ->assertJsonPath('data.invoice.status', 'open');
        $this->assertSame(0, Payment::withoutGymScope()->count());
    }

    public function test_player_stripe_checkout_returns_redirect(): void
    {
        config(['billing.stripe.secret' => 'sk_test_x', 'billing.stripe.webhook_secret' => 'whsec_x']);
        \Illuminate\Support\Facades\Http::fake(['api.stripe.com/*' => \Illuminate\Support\Facades\Http::response(['id' => 'cs_test_1', 'url' => 'https://checkout.stripe.com/c/cs_test_1'])]);
        $gym = $this->makeGym();
        settings()->set('payments.provider', 'stripe', $gym->id);
        $player = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $this->actingAsUser($player);

        $this->postJson('/api/v1/player/checkout', ['plan_id' => $plan->id])->assertCreated()
            ->assertJsonPath('data.checkout.type', 'redirect')
            ->assertJsonPath('data.checkout.url', 'https://checkout.stripe.com/c/cs_test_1')
            ->assertJsonPath('data.membership.status', 'pending');
    }
}
