<?php

namespace App\Services\Billing;

use App\Models\Invoice;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Player;
use App\Models\User;
use App\Services\Billing\Gateways\Data\CheckoutSession;
use App\Services\Billing\Gateways\Data\PayableIntent;
use App\Services\Billing\Gateways\GatewayException;
use App\Services\Billing\Gateways\GatewayManager;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Player self-checkout: pending membership + open invoice + gateway checkout.
 * The membership is activated ONLY by a verified webhook or a staff manual confirmation.
 */
class CheckoutService
{
    public function __construct(
        private InvoiceService $invoices,
        private CouponService $coupons,
        private MembershipService $memberships,
        private GatewayManager $gateways,
    ) {
    }

    /** @return array{membership: Membership, invoice: Invoice, checkout: CheckoutSession|null} */
    public function start(Player $player, MembershipPlan $plan, ?string $couponCode, User $user): array
    {
        if (! $plan->is_active || ! $plan->is_public) {
            throw ValidationException::withMessages(['plan_id' => [__('billing.plan_unavailable')]]);
        }
        $live = Membership::where('player_id', $player->id)->whereIn('status', ['active', 'trial', 'paused'])->exists();
        if ($live) {
            throw ValidationException::withMessages(['plan_id' => [__('billing.already_member')]]);
        }

        $coupon = null;
        if ($couponCode) {
            $coupon = $this->coupons->find($couponCode);
            $this->coupons->assertUsable($coupon, $plan, $player->id, 'coupon_code');
        }
        $gateway = $this->gateways->forGym((int) $player->gym_id);

        [$membership, $invoice] = DB::transaction(function () use ($player, $plan, $coupon, $user, $gateway) {
            // Abandon previous unpaid self-checkouts.
            $stale = Membership::where('player_id', $player->id)->where('status', 'pending')->lockForUpdate()->get();
            foreach ($stale as $old) {
                Invoice::where('membership_id', $old->id)->whereIn('status', ['open', 'draft'])->where('amount_paid', 0)
                    ->update(['status' => 'void', 'voided_at' => now()]);
                $this->memberships->transition($old, 'cancelled', 'cancelled', $user, fn ($m) => $m->cancelled_at = now(), ['reason' => 'superseded_checkout']);
            }

            $membership = Membership::create([
                'player_id' => $player->id,
                'plan_id' => $plan->id,
                'status' => 'pending',
                'starts_at' => now(),
                'price' => $plan->price,
                'currency' => $plan->currency,
                'coupon_id' => $coupon?->id,
                'provider' => $gateway->key(),
                'auto_renew' => $plan->isRecurring(),
                'created_by' => $user->id,
            ]);
            $this->memberships->record($membership, 'created', null, 'pending', ['source' => 'checkout'], $user);

            $discount = $this->coupons->discountFor($coupon, (float) $plan->price);
            $invoice = $this->invoices->forMembership($membership, $plan, $coupon, $discount, $user->id, $gateway->key());

            if ((float) $invoice->total <= 0) {
                $this->invoices->applyPayment($invoice, 0);
                $this->coupons->redeemForInvoice($invoice);
                $this->memberships->activate($membership, null, $user);
            }

            return [$membership, $invoice];
        });

        $checkout = null;
        if ($invoice->fresh()->status !== 'paid') {
            try {
                $checkout = $gateway->createCheckout(PayableIntent::fromInvoice($invoice, $plan, $user->email));
            } catch (GatewayException $e) {
                throw ValidationException::withMessages(['payment' => [__('billing.gateway_error')]]);
            }
            if ($checkout->id) {
                $invoice->forceFill(['provider_checkout_id' => $checkout->id])->save();
            }
        }

        return ['membership' => $membership->fresh(['plan']), 'invoice' => $invoice->fresh('items'), 'checkout' => $checkout];
    }
}
