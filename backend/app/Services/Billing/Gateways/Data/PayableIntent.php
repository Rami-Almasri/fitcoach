<?php

namespace App\Services\Billing\Gateways\Data;

use App\Models\Invoice;
use App\Models\MembershipPlan;

/**
 * What the customer is paying for. Built from an Invoice (usual case) so any payable
 * (membership, program purchase, ...) can go through the same gateway call.
 */
final class PayableIntent
{
    public function __construct(
        public readonly int $gymId,
        public readonly int $invoiceId,
        public readonly float $amount,
        public readonly string $currency,
        public readonly string $description,
        public readonly ?string $customerEmail = null,
        public readonly ?string $recurringPriceId = null, // provider price id → subscription mode
        public readonly array $metadata = [],
    ) {
    }

    public static function fromInvoice(Invoice $invoice, ?MembershipPlan $plan = null, ?string $email = null): self
    {
        $invoice->loadMissing('items');
        $description = $invoice->items->pluck('description')->implode(', ') ?: ('Invoice '.$invoice->number);
        $recurring = $plan && $plan->isRecurring() && $plan->provider_price_id && (float) $invoice->discount_total == 0.0
            ? $plan->provider_price_id : null;

        return new self(
            gymId: (int) $invoice->gym_id,
            invoiceId: (int) $invoice->id,
            amount: (float) $invoice->balance(),
            currency: strtoupper($invoice->currency),
            description: mb_substr($description, 0, 250),
            customerEmail: $email,
            recurringPriceId: $recurring,
            metadata: array_filter([
                'gym_id' => (string) $invoice->gym_id,
                'invoice_id' => (string) $invoice->id,
                'membership_id' => $invoice->membership_id ? (string) $invoice->membership_id : null,
                'player_id' => $invoice->player_id ? (string) $invoice->player_id : null,
            ]),
        );
    }
}
