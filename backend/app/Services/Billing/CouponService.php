<?php

namespace App\Services\Billing;

use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\Invoice;
use App\Models\MembershipPlan;
use App\Models\Payment;
use Illuminate\Validation\ValidationException;

/** Coupon validation + atomic redemption (counted on successful payment only). */
class CouponService
{
    public function find(string $code): ?Coupon
    {
        return Coupon::where('code', strtoupper(trim($code)))->first();
    }

    /**
     * Validate a code for a plan (and optionally a player) and return the price breakdown.
     *
     * @throws ValidationException
     */
    public function validate(string $code, MembershipPlan $plan, ?int $playerId = null, string $field = 'code'): array
    {
        $coupon = $this->find($code);
        $this->assertUsable($coupon, $plan, $playerId, $field);

        return $this->breakdown($plan, $coupon);
    }

    public function assertUsable(?Coupon $coupon, MembershipPlan $plan, ?int $playerId, string $field = 'code'): void
    {
        $fail = fn (string $key) => throw ValidationException::withMessages([$field => [__('billing.coupon.'.$key)]]);

        if (! $coupon || ! $coupon->is_active) {
            $fail('invalid');
        }
        if ($coupon->starts_at && $coupon->starts_at->isFuture()) {
            $fail('not_started');
        }
        if ($coupon->expires_at && $coupon->expires_at->isPast()) {
            $fail('expired');
        }
        if ($coupon->usage_limit !== null && $coupon->times_redeemed >= $coupon->usage_limit) {
            $fail('usage_limit');
        }
        if ($playerId && $coupon->per_user_limit !== null
            && CouponRedemption::where('coupon_id', $coupon->id)->where('player_id', $playerId)->count() >= $coupon->per_user_limit) {
            $fail('per_user_limit');
        }
        if (! $coupon->appliesToPlan($plan->id)) {
            $fail('plan');
        }
        if ($coupon->type === 'fixed' && $coupon->currency && strtoupper($coupon->currency) !== strtoupper($plan->currency)) {
            $fail('currency');
        }
    }

    public function discountFor(?Coupon $coupon, float $amount): float
    {
        if (! $coupon) {
            return 0.0;
        }
        $discount = $coupon->type === 'percent'
            ? round($amount * min(100, (float) $coupon->value) / 100, 2)
            : round((float) $coupon->value, 2);

        return min($amount, max(0, $discount));
    }

    public function breakdown(MembershipPlan $plan, ?Coupon $coupon): array
    {
        $subtotal = round((float) $plan->price, 2);
        $discount = $this->discountFor($coupon, $subtotal);
        $taxPercent = (float) settings('payments.tax_percent', 0);
        $tax = round(($subtotal - $discount) * $taxPercent / 100, 2);

        return [
            'valid' => true,
            'code' => $coupon?->code,
            'type' => $coupon?->type,
            'value' => $coupon ? (float) $coupon->value : null,
            'plan_id' => $plan->id,
            'currency' => $plan->currency,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'tax_percent' => $taxPercent,
            'tax' => $tax,
            'total' => round($subtotal - $discount + $tax, 2),
        ];
    }

    /** Count a redemption for a paid invoice. Idempotent per invoice; the coupon row is locked. Call inside a transaction. */
    public function redeemForInvoice(Invoice $invoice, ?Payment $payment = null): void
    {
        if (! $invoice->coupon_id) {
            return;
        }
        $coupon = Coupon::withTrashed()->whereKey($invoice->coupon_id)->lockForUpdate()->first();
        if (! $coupon) {
            return;
        }
        if (CouponRedemption::where('coupon_id', $coupon->id)->where('invoice_id', $invoice->id)->exists()) {
            return;
        }
        CouponRedemption::create([
            'gym_id' => $invoice->gym_id,
            'coupon_id' => $coupon->id,
            'player_id' => $invoice->player_id,
            'invoice_id' => $invoice->id,
            'payment_id' => $payment?->id,
            'discount_amount' => $invoice->discount_total,
            'redeemed_at' => now(),
        ]);
        $coupon->increment('times_redeemed');
    }
}
