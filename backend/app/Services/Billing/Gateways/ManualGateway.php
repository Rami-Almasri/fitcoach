<?php

namespace App\Services\Billing\Gateways;

use App\Contracts\PaymentGateway;
use App\Models\Membership;
use App\Models\Payment;
use App\Services\Billing\Gateways\Data\CheckoutSession;
use App\Services\Billing\Gateways\Data\PayableIntent;
use App\Services\Billing\Gateways\Data\RefundResult;
use App\Services\Billing\Gateways\Data\WebhookEvent;
use Illuminate\Http\Request;

/**
 * Offline payments (cash, bank transfer, card terminal) recorded by staff.
 * Checkout returns the gym's payment instructions (setting payments.manual_instructions);
 * the membership stays pending until staff confirm the payment.
 */
class ManualGateway implements PaymentGateway
{
    public function key(): string
    {
        return 'manual';
    }

    public function isAvailable(): bool
    {
        return true;
    }

    public function createCheckout(PayableIntent $intent): CheckoutSession
    {
        $instructions = (string) (settings()->get('payments.manual_instructions', null, $intent->gymId) ?? '');

        return new CheckoutSession(
            provider: $this->key(),
            type: 'instructions',
            id: null,
            url: null,
            instructions: $instructions !== '' ? $instructions : __('billing.manual_instructions_default'),
        );
    }

    public function refund(Payment $payment, float $amount, ?string $reason = null): RefundResult
    {
        // Money is returned offline by staff; we only record it.
        return new RefundResult('succeeded');
    }

    public function cancelSubscription(Membership $membership, bool $atPeriodEnd = true): void
    {
    }

    public function verifyWebhook(Request $request): WebhookEvent
    {
        throw new InvalidWebhookSignature('Manual payments have no webhooks.');
    }

    public function parseEvent(array $payload): WebhookEvent
    {
        throw new InvalidWebhookSignature('Manual payments have no webhooks.');
    }
}
