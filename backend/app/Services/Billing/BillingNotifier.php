<?php

namespace App\Services\Billing;

use App\Models\Invoice;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\Player;
use App\Services\Notifications\NotificationService;

/** Builds template variables and sends billing notifications to the player's user account. */
class BillingNotifier
{
    public function __construct(private NotificationService $notifications)
    {
    }

    public function membership(Membership $membership, string $event, array $extra = []): void
    {
        $membership->loadMissing(['plan', 'player.user']);
        $user = $membership->player?->user;
        if (! $user) {
            return;
        }

        $this->notifications->notify($user, $event, array_merge([
            'player_name' => $user->first_name ?: $user->name,
            'plan_name' => $membership->plan?->name,
            'ends_at' => $membership->current_period_end?->toDateString() ?? $membership->ends_at?->toDateString(),
            'days' => $membership->daysRemaining(),
            'amount' => number_format((float) $membership->price, 2),
            'currency' => $membership->currency,
            'membership_id' => $membership->id,
        ], $extra), ['membership_id' => $membership->id]);
    }

    public function payment(Payment $payment, string $event, array $extra = []): void
    {
        $payment->loadMissing(['player.user', 'invoice']);
        $user = $payment->player?->user;
        if (! $user) {
            return;
        }

        $this->notifications->notify($user, $event, array_merge([
            'player_name' => $user->first_name ?: $user->name,
            'amount' => number_format((float) $payment->amount, 2),
            'currency' => $payment->currency,
            'invoice_number' => $payment->invoice?->number,
            'payment_id' => $payment->id,
        ], $extra), ['payment_id' => $payment->id]);
    }

    public function invoiceFailure(?Invoice $invoice, ?Player $player, ?Membership $membership, string $reason = ''): void
    {
        if ($membership) {
            $this->membership($membership, 'payment.failed', [
                'reason' => $reason,
                'invoice_number' => $invoice?->number,
                'amount' => number_format((float) ($invoice?->total ?? $membership->price), 2),
            ]);
        }
    }
}
