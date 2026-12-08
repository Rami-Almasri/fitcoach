<?php

namespace App\Services\Billing;

use App\Events\MembershipActivated;
use App\Models\Coupon;
use App\Models\Membership;
use App\Models\MembershipEvent;
use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\Player;
use App\Models\User;
use App\Services\Billing\Gateways\GatewayManager;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Membership state machine and lifecycle operations (gym → player layer).
 * Every operation is transactional, writes a membership_events row and is audited.
 * Plan changes take effect immediately WITHOUT proration (documented decision).
 */
class MembershipService
{
    public function __construct(
        private InvoiceService $invoices,
        private CouponService $coupons,
        private BillingNotifier $notifier,
        private GatewayManager $gateways,
    ) {
    }

    /**
     * Assign a plan to a player (staff).
     * payment_mode: manual  → invoice + staff-recorded payment → active/trial immediately
     *               pending → open invoice; activates when paid (manual confirmation or provider webhook)
     *
     * @return array{membership: Membership, invoice: \App\Models\Invoice|null, payment: Payment|null}
     */
    public function assign(Player $player, MembershipPlan $plan, array $opts, ?User $actor = null): array
    {
        $coupon = null;
        if (! empty($opts['coupon_code'])) {
            $coupon = $this->coupons->find($opts['coupon_code']);
            $this->coupons->assertUsable($coupon, $plan, $player->id, 'coupon_code');
        }
        $mode = $opts['payment_mode'] ?? 'pending';

        $result = DB::transaction(function () use ($player, $plan, $opts, $actor, $coupon, $mode) {
            $membership = Membership::create([
                'player_id' => $player->id,
                'plan_id' => $plan->id,
                'status' => 'pending',
                'starts_at' => isset($opts['starts_at']) ? Carbon::parse($opts['starts_at']) : now(),
                'price' => array_key_exists('price', $opts) && $opts['price'] !== null ? $opts['price'] : $plan->price,
                'currency' => $plan->currency,
                'coupon_id' => $coupon?->id,
                'provider' => 'manual',
                'auto_renew' => $opts['auto_renew'] ?? $plan->isRecurring(),
                'notes' => $opts['notes'] ?? null,
                'created_by' => $actor?->id,
            ]);
            $this->record($membership, 'created', null, 'pending', ['payment_mode' => $mode], $actor);

            $discount = $this->coupons->discountFor($coupon, (float) $membership->price);
            $invoice = $this->invoices->forMembership($membership, $plan, $coupon, $discount, $actor?->id);
            $payment = null;

            if ((float) $invoice->total <= 0) {
                // Free plan / 100% coupon: nothing to collect.
                $this->invoices->applyPayment($invoice, 0);
                $this->coupons->redeemForInvoice($invoice);
                $this->activate($membership, null, $actor);
            } elseif ($mode === 'manual') {
                [$payment] = app(PaymentService::class)->recordManualPayment($invoice, [
                    'amount' => (float) $invoice->total,
                    'method' => $opts['method'] ?? 'cash',
                    'paid_at' => $opts['paid_at'] ?? null,
                    'notes' => $opts['payment_notes'] ?? null,
                ], $opts['idempotency_key'] ?? null, $actor);
            }

            return ['membership' => $membership->fresh(), 'invoice' => $invoice->fresh('items'), 'payment' => $payment];
        });

        audit('membership.assigned', $result['membership'], ['plan_id' => $plan->id, 'payment_mode' => $mode]);

        return $result;
    }

    /**
     * Called when an invoice linked to the membership is fully paid (manual or webhook).
     * pending → trial|active (first period); active/past_due/expired → renewed period.
     */
    public function activate(Membership $membership, ?Payment $payment = null, ?User $actor = null, ?CarbonInterface $periodEnd = null): Membership
    {
        $membership = Membership::whereKey($membership->id)->lockForUpdate()->firstOrFail();
        $membership->loadMissing('plan');
        $plan = $membership->plan;
        $from = $membership->status;

        if ($from === 'pending') {
            $start = $membership->starts_at && $membership->starts_at->isFuture() ? $membership->starts_at->copy() : now();
            $trialEnd = $plan->trial_days > 0 ? $start->copy()->addDays($plan->trial_days) : null;
            [$end, $endsAt] = $this->periodFor($plan, $trialEnd ?? $start, $start);
            $to = $trialEnd ? 'trial' : 'active';
            $membership->forceFill([
                'status' => $to,
                'starts_at' => $start,
                'trial_ends_at' => $trialEnd,
                'current_period_start' => $start,
                'current_period_end' => $periodEnd ?? $end,
                'ends_at' => $endsAt,
                'past_due_at' => null,
            ]);
        } else {
            if (! $membership->canTransitionTo('active')) {
                throw ValidationException::withMessages(['status' => [__('billing.invalid_transition', ['from' => $from, 'to' => 'active'])]]);
            }
            // Renewal: a new period starts at the previous end (past_due / active) or now (expired).
            $base = $from === 'expired' || ! $membership->current_period_end ? now() : $membership->current_period_end->copy();
            [$end, $endsAt] = $this->periodFor($plan, $base, $membership->starts_at ?? $base);
            $to = 'active';
            $membership->forceFill([
                'status' => 'active',
                'current_period_start' => $base,
                'current_period_end' => $periodEnd ?? $end,
                'ends_at' => $endsAt ?? $membership->ends_at,
                'past_due_at' => null,
                'expiring_notified_at' => null,
                'trial_ends_at' => $from === 'trial' ? $membership->trial_ends_at : $membership->trial_ends_at,
            ]);
        }
        $membership->save();
        $this->record($membership, $from === 'pending' ? 'activated' : 'renewed', $from, $to, ['payment_id' => $payment?->id], $actor);

        if (! in_array($from, ['active', 'trial'], true)) {
            DB::afterCommit(function () use ($membership) {
                event(new MembershipActivated($membership));
                $this->notifier->membership($membership, 'membership.activated');
            });
        }

        return $membership;
    }

    public function changePlan(Membership $membership, MembershipPlan $plan, ?User $actor = null, ?float $price = null): Membership
    {
        if (! $membership->isLive() && $membership->status !== 'pending') {
            throw ValidationException::withMessages(['status' => [__('billing.membership_not_live')]]);
        }

        return DB::transaction(function () use ($membership, $plan, $actor, $price) {
            $old = $membership->plan_id;
            $membership->forceFill([
                'plan_id' => $plan->id,
                'price' => $price ?? $plan->price,
                'currency' => $plan->currency,
                'auto_renew' => $plan->isRecurring() && ! $membership->cancel_at_period_end,
            ])->save();
            $this->record($membership, 'plan_changed', $membership->status, $membership->status, ['from_plan_id' => $old, 'to_plan_id' => $plan->id, 'proration' => false], $actor);

            return $membership->fresh();
        });
    }

    public function pause(Membership $membership, ?string $resumeAt = null, ?string $reason = null, ?User $actor = null): Membership
    {
        return $this->transition($membership, 'paused', 'paused', $actor, function (Membership $m) use ($resumeAt) {
            $m->paused_at = now();
            $m->resume_at = $resumeAt ? Carbon::parse($resumeAt) : null;
        }, ['reason' => $reason, 'resume_at' => $resumeAt], ['active', 'trial']);
    }

    /** Resume a paused membership; the access period is extended by the paused duration. */
    public function resume(Membership $membership, ?User $actor = null): Membership
    {
        return $this->transition($membership, 'active', 'resumed', $actor, function (Membership $m) {
            $pausedDays = $m->paused_at ? (int) ceil($m->paused_at->diffInHours(now()) / 24) : 0;
            if ($pausedDays > 0 && $m->current_period_end) {
                $m->current_period_end = $m->current_period_end->copy()->addDays($pausedDays);
                if ($m->ends_at) {
                    $m->ends_at = $m->ends_at->copy()->addDays($pausedDays);
                }
            }
            $m->paused_at = null;
            $m->resume_at = null;
        }, [], ['paused']);
    }

    /** Cancel immediately, or at the end of the current period (keeps access until then). */
    public function cancel(Membership $membership, bool $immediately, ?string $reason = null, ?User $actor = null): Membership
    {
        if ($membership->provider !== 'manual' && $membership->provider_subscription_id && $this->gateways->has($membership->provider)) {
            $this->gateways->driver($membership->provider)->cancelSubscription($membership, ! $immediately);
        }

        if ($immediately) {
            return $this->transition($membership, 'cancelled', 'cancelled', $actor, function (Membership $m) use ($reason) {
                $m->cancelled_at = now();
                $m->ends_at = now();
                $m->auto_renew = false;
                $m->cancellation_reason = $reason;
            }, ['reason' => $reason, 'immediately' => true]);
        }

        if (! in_array($membership->status, ['active', 'trial', 'past_due', 'paused'], true)) {
            throw ValidationException::withMessages(['status' => [__('billing.invalid_transition', ['from' => $membership->status, 'to' => 'cancelled'])]]);
        }

        return DB::transaction(function () use ($membership, $reason, $actor) {
            $membership->forceFill([
                'cancel_at_period_end' => true,
                'auto_renew' => false,
                'cancellation_reason' => $reason,
            ])->save();
            $this->record($membership, 'cancel_scheduled', $membership->status, $membership->status, ['reason' => $reason], $actor);

            return $membership->fresh();
        });
    }

    /**
     * Renew for another period. manual → invoice + payment recorded now; pending → open invoice
     * (membership renews when it is paid).
     *
     * @return array{membership: Membership, invoice: \App\Models\Invoice, payment: Payment|null}
     */
    public function renew(Membership $membership, array $opts, ?User $actor = null): array
    {
        if (! in_array($membership->status, ['active', 'trial', 'past_due', 'expired'], true)) {
            throw ValidationException::withMessages(['status' => [__('billing.invalid_transition', ['from' => $membership->status, 'to' => 'active'])]]);
        }

        return DB::transaction(function () use ($membership, $opts, $actor) {
            $membership->loadMissing('plan');
            $membership->forceFill(['cancel_at_period_end' => false])->save();
            $invoice = $this->invoices->forMembership($membership, $membership->plan, null, 0, $actor?->id);
            $payment = null;
            if (($opts['payment_mode'] ?? 'manual') === 'manual') {
                [$payment] = app(PaymentService::class)->recordManualPayment($invoice, [
                    'amount' => (float) $invoice->total,
                    'method' => $opts['method'] ?? 'cash',
                    'paid_at' => $opts['paid_at'] ?? null,
                ], $opts['idempotency_key'] ?? null, $actor);
            } else {
                $this->record($membership, 'renewal_invoiced', $membership->status, $membership->status, ['invoice_id' => $invoice->id], $actor);
            }

            return ['membership' => $membership->fresh(), 'invoice' => $invoice->fresh('items'), 'payment' => $payment];
        });
    }

    public function extend(Membership $membership, int $days, ?string $reason = null, ?User $actor = null): Membership
    {
        if (! $membership->isLive()) {
            throw ValidationException::withMessages(['status' => [__('billing.membership_not_live')]]);
        }

        return DB::transaction(function () use ($membership, $days, $reason, $actor) {
            $base = $membership->current_period_end ?? now();
            $membership->current_period_end = $base->copy()->addDays($days);
            if ($membership->ends_at) {
                $membership->ends_at = $membership->ends_at->copy()->addDays($days);
            }
            $membership->expiring_notified_at = null;
            $membership->save();
            $this->record($membership, 'extended', $membership->status, $membership->status, ['days' => $days, 'reason' => $reason], $actor);

            return $membership->fresh();
        });
    }

    public function markPastDue(Membership $membership, ?string $reason = null): Membership
    {
        return $this->transition($membership, 'past_due', 'past_due', null, function (Membership $m) {
            $m->past_due_at = now();
        }, ['reason' => $reason]);
    }

    public function expire(Membership $membership, ?string $reason = null): Membership
    {
        $m = $this->transition($membership, 'expired', 'expired', null, function (Membership $m) {
            $m->ends_at = $m->ends_at ?? now();
            $m->auto_renew = false;
        }, ['reason' => $reason]);
        DB::afterCommit(fn () => $this->notifier->membership($m, 'membership.expired'));

        return $m;
    }

    /** Period end reached on a cancel_at_period_end membership. */
    public function finalizeScheduledCancellation(Membership $membership): Membership
    {
        return $this->transition($membership, 'cancelled', 'cancelled', null, function (Membership $m) {
            $m->cancelled_at = now();
            $m->ends_at = $m->current_period_end ?? now();
            $m->auto_renew = false;
        }, ['reason' => 'period_end']);
    }

    /**
     * Compute [current_period_end, ends_at] for a period starting at $from.
     * Fixed-term plans (duration_days) end at starts_at + duration; one-time plans without duration never expire.
     */
    public function periodFor(MembershipPlan $plan, CarbonInterface $from, CarbonInterface $membershipStart): array
    {
        $from = Carbon::instance($from);
        $count = max(1, (int) $plan->interval_count);
        $endsAt = $plan->duration_days ? Carbon::instance($membershipStart)->copy()->addDays($plan->duration_days) : null;

        $end = match ($plan->billing_interval) {
            'day' => $from->copy()->addDays($count),
            'week' => $from->copy()->addWeeks($count),
            'month' => $from->copy()->addMonthsNoOverflow($count),
            'year' => $from->copy()->addYearsNoOverflow($count),
            default => $endsAt?->copy(), // one_time
        };
        if ($endsAt && (! $end || $end->greaterThan($endsAt))) {
            $end = $endsAt->copy();
        }

        return [$end, $endsAt];
    }

    /** Apply a validated status transition with history + audit. */
    public function transition(Membership $membership, string $to, string $type, ?User $actor = null, ?callable $mutate = null, array $meta = [], ?array $allowedFrom = null): Membership
    {
        return DB::transaction(function () use ($membership, $to, $type, $actor, $mutate, $meta, $allowedFrom) {
            $m = Membership::whereKey($membership->id)->lockForUpdate()->firstOrFail();
            $from = $m->status;
            if (! $m->canTransitionTo($to) || ($allowedFrom !== null && ! in_array($from, $allowedFrom, true))) {
                throw ValidationException::withMessages(['status' => [__('billing.invalid_transition', ['from' => $from, 'to' => $to])]]);
            }
            $m->status = $to;
            if ($mutate) {
                $mutate($m);
            }
            $m->save();
            $this->record($m, $type, $from, $to, array_filter($meta, fn ($v) => $v !== null), $actor);

            return $m;
        });
    }

    public function record(Membership $membership, string $type, ?string $from, ?string $to, array $meta = [], ?User $actor = null): void
    {
        MembershipEvent::create([
            'gym_id' => $membership->gym_id,
            'membership_id' => $membership->id,
            'type' => $type,
            'from_status' => $from,
            'to_status' => $to,
            'meta' => $meta ?: null,
            'user_id' => $actor?->id ?? auth()->id(),
        ]);
    }

    /** The player's current (live or pending) membership, most recent first. */
    public function currentFor(Player $player): ?Membership
    {
        return Membership::with(['plan', 'coupon'])
            ->where('player_id', $player->id)
            ->whereIn('status', [...Membership::LIVE, 'pending'])
            ->orderByRaw("FIELD(status, 'active', 'trial', 'past_due', 'paused', 'pending')")
            ->latest('id')
            ->first();
    }

    public function couponFor(?string $code): ?Coupon
    {
        return $code ? $this->coupons->find($code) : null;
    }
}
