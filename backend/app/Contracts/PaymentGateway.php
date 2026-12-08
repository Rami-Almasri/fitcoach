<?php

namespace App\Contracts;

use App\Models\Membership;
use App\Models\Payment;
use App\Services\Billing\Gateways\Data\CheckoutSession;
use App\Services\Billing\Gateways\Data\PayableIntent;
use App\Services\Billing\Gateways\Data\RefundResult;
use App\Services\Billing\Gateways\Data\WebhookEvent;
use Illuminate\Http\Request;

/**
 * Payment provider driver. Implementations: ManualGateway (default), StripeGateway.
 * Add a provider by implementing this interface and registering it in GatewayManager::DRIVERS.
 *
 * Rule: a payment is NEVER considered successful because the frontend says so — only a verified
 * webhook (parseEvent → WebhookProcessor) or a staff manual confirmation records a succeeded Payment.
 */
interface PaymentGateway
{
    /** Driver key stored on payments.provider / memberships.provider. */
    public function key(): string;

    /** Whether the driver is configured (keys present) and usable. */
    public function isAvailable(): bool;

    /** Start a checkout for an invoice (redirect URL for hosted providers, instructions for manual). */
    public function createCheckout(PayableIntent $intent): CheckoutSession;

    /** Refund (part of) a payment at the provider. Amount in major units (e.g. 12.50). */
    public function refund(Payment $payment, float $amount, ?string $reason = null): RefundResult;

    /** Cancel a provider-managed subscription (no-op for manual). */
    public function cancelSubscription(Membership $membership, bool $atPeriodEnd = true): void;

    /**
     * Verify the authenticity of an inbound webhook request and return the normalised event.
     *
     * @throws \App\Services\Billing\Gateways\InvalidWebhookSignature
     */
    public function verifyWebhook(Request $request): WebhookEvent;

    /** Normalise a stored raw payload (e.g. when re-processing) into a WebhookEvent. */
    public function parseEvent(array $payload): WebhookEvent;
}
