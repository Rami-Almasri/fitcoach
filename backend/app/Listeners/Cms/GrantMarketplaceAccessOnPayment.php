<?php

namespace App\Listeners\Cms;

use App\Events\PaymentCompleted;
use App\Models\ProgramPurchase;
use App\Services\Marketplace\MarketplaceService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Grants marketplace access when the billing module reports a completed payment for a program purchase:
 *  - payment.payable is a `program_purchase`, or
 *  - payment.invoice_id points to an invoice whose item is itemable `program_purchase` (gateway checkout flow).
 * Defensive: ignores anything else and never throws.
 */
class GrantMarketplaceAccessOnPayment
{
    public function __construct(private MarketplaceService $marketplace)
    {
    }

    public function handle(PaymentCompleted $event): void
    {
        try {
            $payment = $event->payment;
            $purchaseId = null;
            $type = $payment->payable_type ?? null;
            if ($type === 'program_purchase' || $type === ProgramPurchase::class) {
                $purchaseId = $payment->payable_id;
            } elseif (! empty($payment->invoice_id) && Schema::hasTable('invoice_items')) {
                $purchaseId = DB::table('invoice_items')->where('invoice_id', $payment->invoice_id)
                    ->where('itemable_type', 'program_purchase')->value('itemable_id');
            }
            if (! $purchaseId) {
                return;
            }
            $purchase = ProgramPurchase::withoutGymScope()->find($purchaseId);
            if (! $purchase || $purchase->status === 'paid') {
                return;
            }
            tenant()->runAs($purchase->gym_id, fn () => $this->marketplace->markPaid($purchase, $payment->id));
        } catch (\Throwable $e) {
            Log::error('Marketplace access grant failed', ['payment_id' => $event->payment->id ?? null, 'error' => $e->getMessage()]);
        }
    }
}
