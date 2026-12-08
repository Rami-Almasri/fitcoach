<?php

namespace App\Services\Billing;

use App\Events\PaymentCompleted;
use App\Models\Invoice;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\User;
use App\Services\Billing\Gateways\GatewayManager;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Records payments and refunds. Idempotency is enforced twice: application-level lookup and
 * DB unique constraints (payments.idempotency_key, payments.provider_payment_id) + row locks,
 * so concurrent identical requests/webhooks can never create two payments.
 */
class PaymentService
{
    public function __construct(
        private InvoiceService $invoices,
        private CouponService $coupons,
        private BillingNotifier $notifier,
        private GatewayManager $gateways,
    ) {
    }

    /**
     * Staff-confirmed offline payment against an invoice.
     *
     * @param  array{amount:float, method?:string, paid_at?:string|null, notes?:string|null}  $data
     * @return array{0: Payment, 1: bool}  [payment, created]
     */
    public function recordManualPayment(Invoice $invoice, array $data, ?string $idempotencyKey = null, ?User $actor = null): array
    {
        $key = $idempotencyKey ? 'manual:'.$invoice->gym_id.':'.hash('sha256', $idempotencyKey) : null;

        if ($key && ($existing = Payment::where('idempotency_key', $key)->first())) {
            return [$this->assertSameRequest($existing, $invoice), false];
        }

        try {
            $payment = DB::transaction(function () use ($invoice, $data, $key, $actor) {
                $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
                if (! in_array($invoice->status, ['open', 'uncollectible'], true)) {
                    throw ValidationException::withMessages(['invoice' => [__('billing.invoice_not_payable')]]);
                }
                $amount = round((float) $data['amount'], 2);
                if ($amount <= 0 || $amount > $invoice->balance() + 0.004) {
                    throw ValidationException::withMessages(['amount' => [__('billing.amount_exceeds_balance', ['balance' => $invoice->balance()])]]);
                }

                $payment = Payment::create([
                    'gym_id' => $invoice->gym_id,
                    'player_id' => $invoice->player_id,
                    'payable_type' => $invoice->membership_id ? 'membership' : 'invoice',
                    'payable_id' => $invoice->membership_id ?? $invoice->id,
                    'invoice_id' => $invoice->id,
                    'amount' => $amount,
                    'currency' => $invoice->currency,
                    'status' => 'succeeded',
                    'provider' => 'manual',
                    'method' => $data['method'] ?? 'cash',
                    'paid_at' => ! empty($data['paid_at']) ? Carbon::parse($data['paid_at']) : now(),
                    'idempotency_key' => $key,
                    'meta' => array_filter(['notes' => $data['notes'] ?? null]) ?: null,
                    'recorded_by' => $actor?->id,
                ]);

                $this->afterPaymentApplied($invoice, $payment, $amount, $actor);

                return $payment;
            });
        } catch (QueryException $e) {
            // Lost a race on the unique idempotency key → return the winner.
            if ($key && $this->isUniqueViolation($e) && ($existing = Payment::where('idempotency_key', $key)->first())) {
                return [$this->assertSameRequest($existing, $invoice), false];
            }
            throw $e;
        }

        return [$payment, true];
    }

    /**
     * Payment confirmed by a verified provider webhook. Idempotent per provider_payment_id.
     *
     * @return array{0: Payment, 1: bool}
     */
    public function recordProviderPayment(Invoice $invoice, string $provider, string $providerPaymentId, float $amount, string $currency, array $meta = []): array
    {
        if ($existing = Payment::where('provider_payment_id', $providerPaymentId)->first()) {
            return [$existing, false];
        }

        try {
            $payment = DB::transaction(function () use ($invoice, $provider, $providerPaymentId, $amount, $currency, $meta) {
                $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
                // Re-check under the invoice lock (serialises concurrent deliveries).
                if ($existing = Payment::where('provider_payment_id', $providerPaymentId)->first()) {
                    return $existing;
                }
                $payment = Payment::create([
                    'gym_id' => $invoice->gym_id,
                    'player_id' => $invoice->player_id,
                    'payable_type' => $invoice->membership_id ? 'membership' : 'invoice',
                    'payable_id' => $invoice->membership_id ?? $invoice->id,
                    'invoice_id' => $invoice->id,
                    'amount' => round($amount, 2),
                    'currency' => strtoupper($currency),
                    'status' => 'succeeded',
                    'provider' => $provider,
                    'provider_payment_id' => $providerPaymentId,
                    'method' => 'card',
                    'paid_at' => now(),
                    'idempotency_key' => $provider.':'.$providerPaymentId,
                    'meta' => $meta ?: null,
                ]);
                $payment->wasRecentlyCreated = true;

                if (in_array($invoice->status, ['open', 'uncollectible', 'draft'], true)) {
                    if ($invoice->status === 'draft') {
                        $invoice = $this->invoices->finalize($invoice);
                    }
                    $this->afterPaymentApplied($invoice, $payment, round($amount, 2));
                }

                return $payment;
            });
        } catch (QueryException $e) {
            if ($this->isUniqueViolation($e) && ($existing = Payment::where('provider_payment_id', $providerPaymentId)->first())) {
                return [$existing, false];
            }
            throw $e;
        }

        return [$payment, $payment->wasRecentlyCreated];
    }

    /** Refund (part of) a payment. Cannot exceed the remaining refundable amount. */
    public function refund(Payment $payment, float $amount, ?string $reason = null, ?User $actor = null): Refund
    {
        return DB::transaction(function () use ($payment, $amount, $reason, $actor) {
            $payment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();
            $amount = round($amount, 2);
            $refundable = $payment->refundable();
            if ($amount <= 0 || $amount > $refundable + 0.004) {
                throw ValidationException::withMessages(['amount' => [__('billing.refund_exceeds', ['max' => $refundable])]]);
            }

            $result = $this->gateways->has($payment->provider)
                ? $this->gateways->driver($payment->provider)->refund($payment, $amount, $reason)
                : $this->gateways->driver('manual')->refund($payment, $amount, $reason);
            if ($result->status === 'failed') {
                throw ValidationException::withMessages(['amount' => [$result->error ?: __('billing.refund_failed')]]);
            }

            $refund = Refund::create([
                'gym_id' => $payment->gym_id,
                'payment_id' => $payment->id,
                'amount' => $amount,
                'reason' => $reason,
                'status' => $result->status,
                'provider_refund_id' => $result->providerRefundId,
                'created_by' => $actor?->id,
            ]);
            $this->applyRefundTotals($payment, round((float) $payment->refunded_amount + $amount, 2));
            audit('payment.refunded', $payment, ['amount' => $amount, 'refund_id' => $refund->id, 'reason' => $reason]);

            return $refund;
        });
    }

    /** Provider reported a cumulative refunded amount (charge.refunded). Creates the delta refund idempotently. */
    public function applyProviderRefund(Payment $payment, float $totalRefunded, ?string $providerRefundId = null): void
    {
        DB::transaction(function () use ($payment, $totalRefunded, $providerRefundId) {
            $payment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();
            if ($providerRefundId && Refund::where('provider_refund_id', $providerRefundId)->exists()) {
                return;
            }
            $delta = round(min((float) $payment->amount, $totalRefunded) - (float) $payment->refunded_amount, 2);
            if ($delta <= 0) {
                return;
            }
            Refund::create([
                'gym_id' => $payment->gym_id,
                'payment_id' => $payment->id,
                'amount' => $delta,
                'reason' => 'provider',
                'status' => 'succeeded',
                'provider_refund_id' => $providerRefundId,
            ]);
            $this->applyRefundTotals($payment, round((float) $payment->refunded_amount + $delta, 2));
        });
    }

    private function applyRefundTotals(Payment $payment, float $refunded): void
    {
        $payment->forceFill([
            'refunded_amount' => $refunded,
            'status' => $refunded + 0.004 >= (float) $payment->amount ? 'refunded' : 'partially_refunded',
        ])->save();
    }

    /** Invoice bookkeeping + membership activation + coupon redemption + events (after commit). */
    private function afterPaymentApplied(Invoice $invoice, Payment $payment, float $amount, ?User $actor = null): void
    {
        $becamePaid = $this->invoices->applyPayment($invoice, $amount);

        if ($becamePaid) {
            $this->coupons->redeemForInvoice($invoice, $payment);
            if ($invoice->membership_id && ($membership = Membership::find($invoice->membership_id))) {
                app(MembershipService::class)->activate($membership, $payment, $actor);
            }
        }

        DB::afterCommit(function () use ($payment) {
            event(new PaymentCompleted($payment));
            $this->notifier->payment($payment, 'payment.completed');
        });
    }

    private function assertSameRequest(Payment $existing, Invoice $invoice): Payment
    {
        if ((int) $existing->invoice_id !== (int) $invoice->id) {
            throw ValidationException::withMessages(['idempotency_key' => [__('billing.idempotency_conflict')]]);
        }

        return $existing;
    }

    private function isUniqueViolation(QueryException $e): bool
    {
        return in_array($e->errorInfo[1] ?? null, [1062, 1586], true) || str_contains($e->getMessage(), 'Duplicate entry');
    }
}
