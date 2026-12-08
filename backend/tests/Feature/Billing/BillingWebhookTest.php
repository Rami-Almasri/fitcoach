<?php

namespace Tests\Feature\Billing;

use App\Models\Membership;
use App\Models\Payment;
use App\Models\WebhookEvent;
use App\Services\Billing\Gateways\StripeGateway;
use Tests\TestCase;

class BillingWebhookTest extends TestCase
{
    use BillingHelpers;

    private const SECRET = 'whsec_test_secret';

    protected function setUp(): void
    {
        parent::setUp();
        config(['billing.stripe.secret' => 'sk_test_x', 'billing.stripe.webhook_secret' => self::SECRET]);
    }

    private function sendWebhook(array $event, ?string $signature = null)
    {
        $payload = json_encode($event);

        return $this->call('POST', '/api/v1/webhooks/stripe', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => $signature ?? StripeGateway::sign($payload, self::SECRET),
        ], $payload);
    }

    private function checkoutEvent(int $gymId, int $invoiceId, string $id = 'evt_1'): array
    {
        return [
            'id' => $id,
            'type' => 'checkout.session.completed',
            'data' => ['object' => [
                'id' => 'cs_test_1', 'payment_status' => 'paid', 'payment_intent' => 'pi_123', 'amount_total' => 10000, 'currency' => 'usd',
                'client_reference_id' => (string) $invoiceId,
                'metadata' => ['gym_id' => (string) $gymId, 'invoice_id' => (string) $invoiceId],
                'customer_details' => ['email' => 'secret@example.com'],
            ]],
        ];
    }

    public function test_valid_signature_activates_membership_and_duplicate_is_noop(): void
    {
        $gym = $this->makeGym();
        $result = $this->assign($gym, $this->playerOf($gym), $this->plan($gym), 'pending');
        $event = $this->checkoutEvent($gym->id, $result['invoice']->id);

        $this->sendWebhook($event)->assertOk()->assertJsonPath('data.duplicate', false)->assertJsonPath('data.status', 'processed');
        $this->sendWebhook($event)->assertOk()->assertJsonPath('data.duplicate', true);
        // Same payment intent delivered under another event id → still one payment.
        $this->sendWebhook($this->checkoutEvent($gym->id, $result['invoice']->id, 'evt_2'))->assertOk();

        $this->assertSame(1, Payment::withoutGymScope()->count());
        $this->assertSame(2, WebhookEvent::count());
        $this->assertSame('active', Membership::withoutGymScope()->find($result['membership']->id)->status);
        $stored = WebhookEvent::first()->payload;
        $this->assertSame('[scrubbed]', $stored['data']['object']['customer_details']);
    }

    public function test_invalid_or_stale_signature_rejected(): void
    {
        $gym = $this->makeGym();
        $result = $this->assign($gym, $this->playerOf($gym), $this->plan($gym), 'pending');
        $event = $this->checkoutEvent($gym->id, $result['invoice']->id);

        $this->sendWebhook($event, 't='.time().',v1=deadbeef')->assertStatus(400);
        $payload = json_encode($event);
        $this->sendWebhook($event, StripeGateway::sign($payload, self::SECRET, time() - 3600))->assertStatus(400);
        $this->assertSame(0, WebhookEvent::count());
        $this->assertSame('pending', Membership::withoutGymScope()->find($result['membership']->id)->status);
    }

    public function test_payment_failed_marks_past_due(): void
    {
        $gym = $this->makeGym();
        $m = $this->assign($gym, $this->playerOf($gym), $this->plan($gym))['membership'];
        Membership::withoutGymScope()->whereKey($m->id)->update(['provider' => 'stripe', 'provider_subscription_id' => 'sub_1']);

        $this->sendWebhook(['id' => 'evt_f', 'type' => 'invoice.payment_failed', 'data' => ['object' => ['id' => 'in_1', 'subscription' => 'sub_1']]])
            ->assertOk()->assertJsonPath('data.status', 'processed');
        $this->assertSame('past_due', Membership::withoutGymScope()->find($m->id)->status);
    }

    public function test_charge_refunded_updates_payment(): void
    {
        $gym = $this->makeGym();
        $result = $this->assign($gym, $this->playerOf($gym), $this->plan($gym), 'pending');
        $this->sendWebhook($this->checkoutEvent($gym->id, $result['invoice']->id))->assertOk();

        $this->sendWebhook(['id' => 'evt_r', 'type' => 'charge.refunded', 'data' => ['object' => [
            'id' => 'ch_1', 'payment_intent' => 'pi_123', 'amount_refunded' => 2500, 'currency' => 'usd', 'refunds' => ['data' => [['id' => 're_1']]],
        ]]])->assertOk();
        $payment = Payment::withoutGymScope()->first();
        $this->assertSame('partially_refunded', $payment->status);
        $this->assertEquals(25, (float) $payment->refunded_amount);
    }
}
