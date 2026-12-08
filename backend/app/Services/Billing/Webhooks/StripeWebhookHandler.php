<?php

namespace App\Services\Billing\Webhooks;

use App\Models\Invoice;
use App\Models\Membership;
use App\Models\Payment;
use App\Services\Billing\BillingNotifier;
use App\Services\Billing\Gateways\Data\WebhookEvent;
use App\Services\Billing\Gateways\StripeGateway;
use App\Services\Billing\InvoiceService;
use App\Services\Billing\MembershipService;
use App\Services\Billing\PaymentService;
use Illuminate\Support\Carbon;

/**
 * Stripe event handlers. Each returns 'processed' or 'ignored'. All handlers are idempotent:
 * payments are unique per provider_payment_id, refunds per provider_refund_id, and state
 * transitions are no-ops when already applied.
 *
 * Provider payment id convention: payment_intent id for one-off checkouts, Stripe invoice id (in_...)
 * for subscription payments (checkout.session.completed in subscription mode and invoice.paid share it).
 */
class StripeWebhookHandler
{
    public function __construct(
        private PaymentService $payments,
        private MembershipService $memberships,
        private InvoiceService $invoices,
        private BillingNotifier $notifier,
    ) {
    }

    public function handle(WebhookEvent $event): string
    {
        return match ($event->type) {
            'checkout.session.completed', 'checkout.session.async_payment_succeeded' => $this->checkoutCompleted($event),
            'invoice.paid', 'invoice.payment_succeeded' => $this->invoicePaid($event),
            'invoice.payment_failed' => $this->invoicePaymentFailed($event),
            'charge.refunded' => $this->chargeRefunded($event),
            'customer.subscription.updated' => $this->subscriptionUpdated($event),
            'customer.subscription.deleted' => $this->subscriptionDeleted($event),
            default => 'ignored',
        };
    }

    private function checkoutCompleted(WebhookEvent $event): string
    {
        $o = $event->object;
        if (! in_array($o['payment_status'] ?? '', ['paid', 'no_payment_required'], true)) {
            return 'ignored'; // async methods: wait for async_payment_succeeded
        }
        $invoiceId = $o['metadata']['invoice_id'] ?? $o['client_reference_id'] ?? null;
        $gymId = $event->gymId ?? $this->gymOfInvoice($invoiceId);
        if (! $invoiceId || ! $gymId) {
            return 'ignored';
        }

        return tenant()->runAs($gymId, function () use ($o, $invoiceId) {
            $invoice = Invoice::find($invoiceId);
            if (! $invoice) {
                return 'ignored';
            }
            if (! empty($o['subscription']) && $invoice->membership_id) {
                Membership::whereKey($invoice->membership_id)->update(['provider' => 'stripe', 'provider_subscription_id' => $o['subscription']]);
            }
            $currency = strtoupper($o['currency'] ?? $invoice->currency);
            $providerId = $o['payment_intent'] ?? $o['invoice'] ?? $o['id'];
            $this->payments->recordProviderPayment(
                $invoice, 'stripe', (string) $providerId,
                StripeGateway::fromMinor($o['amount_total'] ?? 0, $currency) ?: (float) $invoice->balance(),
                $currency,
                array_filter(['checkout_session' => $o['id'] ?? null, 'payment_intent' => $o['payment_intent'] ?? null, 'subscription' => $o['subscription'] ?? null]),
            );

            return 'processed';
        });
    }

    private function invoicePaid(WebhookEvent $event): string
    {
        $o = $event->object;
        $subscriptionId = $o['subscription'] ?? ($o['parent']['subscription_details']['subscription'] ?? null);
        $membership = $subscriptionId ? $this->membershipBySubscription($subscriptionId) : null;
        if (! $membership) {
            return 'ignored';
        }

        return tenant()->runAs($membership->gym_id, function () use ($o, $membership) {
            $membership = Membership::with('plan')->find($membership->id);
            $currency = strtoupper($o['currency'] ?? $membership->currency);
            $amount = StripeGateway::fromMinor($o['amount_paid'] ?? 0, $currency);
            $providerId = (string) ($o['id'] ?? '');
            if ($providerId === '' || Payment::where('provider_payment_id', $providerId)->exists()) {
                return 'processed';
            }
            $periodEnd = isset($o['lines']['data'][0]['period']['end']) ? Carbon::createFromTimestamp((int) $o['lines']['data'][0]['period']['end']) : null;

            // First payment of a self-checkout: pay the open invoice; otherwise create a renewal invoice.
            $invoice = Invoice::where('membership_id', $membership->id)->whereIn('status', ['open', 'uncollectible'])->latest('id')->first()
                ?? $this->invoices->forMembership($membership, $membership->plan, null, 0, null, 'stripe');
            $this->payments->recordProviderPayment($invoice, 'stripe', $providerId, $amount ?: (float) $invoice->balance(), $currency,
                array_filter(['payment_intent' => $o['payment_intent'] ?? null, 'subscription' => $o['subscription'] ?? null]));

            if ($periodEnd) {
                Membership::whereKey($membership->id)->update(['current_period_end' => $periodEnd]);
            }

            return 'processed';
        });
    }

    private function invoicePaymentFailed(WebhookEvent $event): string
    {
        $o = $event->object;
        $subscriptionId = $o['subscription'] ?? ($o['parent']['subscription_details']['subscription'] ?? null);
        $membership = $subscriptionId ? $this->membershipBySubscription($subscriptionId) : null;
        if (! $membership) {
            return 'ignored';
        }

        return tenant()->runAs($membership->gym_id, function () use ($membership, $o) {
            $membership = Membership::find($membership->id);
            $reason = $o['last_finalization_error']['message'] ?? 'payment_failed';
            if ($membership->canTransitionTo('past_due') && $membership->status !== 'past_due') {
                $membership = $this->memberships->markPastDue($membership, $reason);
            }
            $this->notifier->invoiceFailure(null, null, $membership, (string) $reason);

            return 'processed';
        });
    }

    private function chargeRefunded(WebhookEvent $event): string
    {
        $o = $event->object;
        $pi = $o['payment_intent'] ?? null;
        $chargeId = $o['id'] ?? null;
        $payment = Payment::withoutGymScope()
            ->where(function ($q) use ($pi, $chargeId) {
                $q->when($pi, fn ($q) => $q->where('provider_payment_id', $pi)->orWhere('meta->payment_intent', $pi))
                    ->when($chargeId, fn ($q) => $q->orWhere('provider_payment_id', $chargeId));
            })->where('provider', 'stripe')->first();
        if (! $payment) {
            return 'ignored';
        }

        return tenant()->runAs($payment->gym_id, function () use ($payment, $o) {
            $currency = strtoupper($o['currency'] ?? $payment->currency);
            $this->payments->applyProviderRefund(
                $payment,
                StripeGateway::fromMinor($o['amount_refunded'] ?? 0, $currency),
                $o['refunds']['data'][0]['id'] ?? null,
            );

            return 'processed';
        });
    }

    private function subscriptionUpdated(WebhookEvent $event): string
    {
        $o = $event->object;
        $membership = isset($o['id']) ? $this->membershipBySubscription($o['id']) : null;
        if (! $membership) {
            return 'ignored';
        }

        return tenant()->runAs($membership->gym_id, function () use ($membership, $o) {
            $membership = Membership::find($membership->id);
            $periodEnd = $o['current_period_end'] ?? ($o['items']['data'][0]['current_period_end'] ?? null);
            $membership->forceFill(array_filter([
                'cancel_at_period_end' => (bool) ($o['cancel_at_period_end'] ?? false),
                'auto_renew' => ! ($o['cancel_at_period_end'] ?? false),
                'current_period_end' => $periodEnd && in_array($membership->status, ['active', 'trial'], true) ? Carbon::createFromTimestamp((int) $periodEnd) : null,
            ], fn ($v) => $v !== null))->save();

            $target = match ($o['status'] ?? null) {
                'past_due', 'unpaid' => 'past_due',
                'canceled' => 'cancelled',
                default => null,
            };
            if ($target && $membership->status !== $target && $membership->canTransitionTo($target)) {
                $this->memberships->transition($membership, $target, $target === 'cancelled' ? 'cancelled' : 'past_due', null,
                    fn ($m) => $target === 'cancelled' ? $m->cancelled_at = now() : $m->past_due_at = now(), ['source' => 'stripe']);
            }

            return 'processed';
        });
    }

    private function subscriptionDeleted(WebhookEvent $event): string
    {
        $o = $event->object;
        $membership = isset($o['id']) ? $this->membershipBySubscription($o['id']) : null;
        if (! $membership) {
            return 'ignored';
        }

        return tenant()->runAs($membership->gym_id, function () use ($membership) {
            $membership = Membership::find($membership->id);
            if ($membership->status !== 'cancelled' && $membership->canTransitionTo('cancelled')) {
                $this->memberships->transition($membership, 'cancelled', 'cancelled', null, function ($m) {
                    $m->cancelled_at = now();
                    $m->ends_at = now();
                    $m->auto_renew = false;
                }, ['source' => 'stripe']);
            }

            return 'processed';
        });
    }

    private function membershipBySubscription(string $subscriptionId): ?Membership
    {
        return Membership::withoutGymScope()->where('provider_subscription_id', $subscriptionId)->latest('id')->first();
    }

    private function gymOfInvoice(mixed $invoiceId): ?int
    {
        return $invoiceId ? Invoice::withoutGymScope()->whereKey($invoiceId)->value('gym_id') : null;
    }
}
