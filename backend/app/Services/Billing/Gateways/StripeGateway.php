<?php

namespace App\Services\Billing\Gateways;

use App\Contracts\PaymentGateway;
use App\Models\Membership;
use App\Models\Payment;
use App\Services\Billing\Gateways\Data\CheckoutSession;
use App\Services\Billing\Gateways\Data\PayableIntent;
use App\Services\Billing\Gateways\Data\RefundResult;
use App\Services\Billing\Gateways\Data\WebhookEvent;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/**
 * Stripe driver over plain HTTPS (no SDK): Checkout Sessions, Refunds, Subscriptions cancel,
 * and webhook signature verification (Stripe-Signature: t=<ts>,v1=<hmac_sha256(t.payload)>).
 * Enabled only when STRIPE_SECRET and STRIPE_WEBHOOK_SECRET are set.
 */
class StripeGateway implements PaymentGateway
{
    /** Currencies without minor units. */
    private const ZERO_DECIMAL = ['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF'];

    public function key(): string
    {
        return 'stripe';
    }

    public function isAvailable(): bool
    {
        return (bool) config('billing.stripe.secret') && (bool) config('billing.stripe.webhook_secret');
    }

    public function createCheckout(PayableIntent $intent): CheckoutSession
    {
        $base = rtrim((string) config('app.frontend_url', config('app.url')), '/');
        $params = [
            'client_reference_id' => (string) $intent->invoiceId,
            'success_url' => $base.config('billing.checkout_success_path'),
            'cancel_url' => $base.config('billing.checkout_cancel_path'),
            'metadata' => $intent->metadata,
        ];
        if ($intent->customerEmail) {
            $params['customer_email'] = $intent->customerEmail;
        }

        if ($intent->recurringPriceId) {
            $params['mode'] = 'subscription';
            $params['line_items'] = [['price' => $intent->recurringPriceId, 'quantity' => 1]];
            $params['subscription_data'] = ['metadata' => $intent->metadata];
        } else {
            $params['mode'] = 'payment';
            $params['line_items'] = [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => strtolower($intent->currency),
                    'unit_amount' => self::toMinor($intent->amount, $intent->currency),
                    'product_data' => ['name' => $intent->description],
                ],
            ]];
            $params['payment_intent_data'] = ['metadata' => $intent->metadata];
        }

        $res = $this->client()
            ->withHeaders(['Idempotency-Key' => 'checkout-'.$intent->gymId.'-'.$intent->invoiceId.'-'.self::toMinor($intent->amount, $intent->currency)])
            ->asForm()
            ->post('/checkout/sessions', $params);
        $data = $this->json($res);

        return new CheckoutSession(
            provider: $this->key(),
            type: 'redirect',
            id: $data['id'] ?? null,
            url: $data['url'] ?? null,
            meta: ['mode' => $params['mode']],
        );
    }

    public function refund(Payment $payment, float $amount, ?string $reason = null): RefundResult
    {
        if (! $payment->provider_payment_id) {
            throw new GatewayException('Payment has no provider reference.');
        }
        $params = ['amount' => self::toMinor($amount, $payment->currency), 'metadata' => ['payment_id' => (string) $payment->id]];
        $params[str_starts_with($payment->provider_payment_id, 'ch_') ? 'charge' : 'payment_intent'] = $payment->provider_payment_id;

        $res = $this->client()
            ->withHeaders(['Idempotency-Key' => 'refund-'.$payment->id.'-'.$params['amount'].'-'.((int) round((float) $payment->refunded_amount * 100))])
            ->asForm()
            ->post('/refunds', $params);
        $data = $this->json($res);

        return new RefundResult(
            status: match ($data['status'] ?? 'pending') {
                'succeeded' => 'succeeded',
                'failed', 'canceled' => 'failed',
                default => 'pending',
            },
            providerRefundId: $data['id'] ?? null,
        );
    }

    public function cancelSubscription(Membership $membership, bool $atPeriodEnd = true): void
    {
        if (! $membership->provider_subscription_id) {
            return;
        }
        $path = '/subscriptions/'.urlencode($membership->provider_subscription_id);
        $res = $atPeriodEnd
            ? $this->client()->asForm()->post($path, ['cancel_at_period_end' => 'true'])
            : $this->client()->delete($path);
        $this->json($res);
    }

    public function verifyWebhook(Request $request): WebhookEvent
    {
        $secret = (string) config('billing.stripe.webhook_secret');
        if ($secret === '') {
            throw new InvalidWebhookSignature('Stripe webhooks are not configured.');
        }
        $payload = $request->getContent();
        if (! self::signatureIsValid($payload, (string) $request->header('Stripe-Signature'), $secret, (int) config('billing.stripe.webhook_tolerance', 300))) {
            throw new InvalidWebhookSignature('Invalid Stripe signature.');
        }
        $data = json_decode($payload, true);
        if (! is_array($data) || empty($data['id']) || empty($data['type'])) {
            throw new InvalidWebhookSignature('Malformed payload.');
        }

        return $this->parseEvent($data);
    }

    public function parseEvent(array $payload): WebhookEvent
    {
        $object = $payload['data']['object'] ?? [];
        $gymId = $object['metadata']['gym_id']
            ?? $object['subscription_details']['metadata']['gym_id']
            ?? $object['lines']['data'][0]['metadata']['gym_id']
            ?? null;

        return new WebhookEvent(
            provider: $this->key(),
            id: (string) $payload['id'],
            type: (string) $payload['type'],
            object: is_array($object) ? $object : [],
            raw: $payload,
            gymId: $gymId !== null && ctype_digit((string) $gymId) ? (int) $gymId : null,
        );
    }

    /** Stripe signature scheme: HMAC-SHA256 of "{t}.{payload}", constant-time compare, timestamp tolerance. */
    public static function signatureIsValid(string $payload, string $header, string $secret, int $tolerance = 300): bool
    {
        $timestamp = null;
        $signatures = [];
        foreach (explode(',', $header) as $part) {
            [$k, $v] = array_pad(explode('=', trim($part), 2), 2, null);
            if ($k === 't') {
                $timestamp = $v;
            } elseif ($k === 'v1' && $v) {
                $signatures[] = $v;
            }
        }
        if (! $timestamp || ! ctype_digit($timestamp) || empty($signatures)) {
            return false;
        }
        if ($tolerance > 0 && abs(time() - (int) $timestamp) > $tolerance) {
            return false;
        }
        $expected = hash_hmac('sha256', $timestamp.'.'.$payload, $secret);
        foreach ($signatures as $sig) {
            if (hash_equals($expected, $sig)) {
                return true;
            }
        }

        return false;
    }

    /** Build a valid header (used by tests / local tooling). */
    public static function sign(string $payload, string $secret, ?int $timestamp = null): string
    {
        $timestamp ??= time();

        return 't='.$timestamp.',v1='.hash_hmac('sha256', $timestamp.'.'.$payload, $secret);
    }

    public static function toMinor(float $amount, string $currency): int
    {
        return in_array(strtoupper($currency), self::ZERO_DECIMAL, true) ? (int) round($amount) : (int) round($amount * 100);
    }

    public static function fromMinor(int|float|null $amount, string $currency): float
    {
        $amount = (float) ($amount ?? 0);

        return in_array(strtoupper($currency), self::ZERO_DECIMAL, true) ? $amount : round($amount / 100, 2);
    }

    private function client(): PendingRequest
    {
        if (! config('billing.stripe.secret')) {
            throw new GatewayException('Stripe is not configured.');
        }

        return Http::baseUrl((string) config('billing.stripe.api_base'))
            ->withToken((string) config('billing.stripe.secret'))
            ->acceptJson()
            ->timeout((int) config('billing.stripe.timeout', 20));
    }

    private function json(Response $res): array
    {
        if ($res->failed()) {
            $message = $res->json('error.message') ?: 'Stripe request failed ('.$res->status().').';
            throw new GatewayException($message);
        }

        return $res->json() ?? [];
    }
}
