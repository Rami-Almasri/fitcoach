<?php

namespace App\Services\Billing;

use App\Models\Coupon;
use App\Models\Invoice;
use App\Models\Membership;
use App\Models\MembershipPlan;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Invoice lifecycle: draft → open (numbered) → paid / void / uncollectible. */
class InvoiceService
{
    /**
     * @param  array{player_id?:int|null, membership_id?:int|null, items:array<int,array>, due_date?:string|null,
     *               notes?:string|null, currency?:string|null, status?:string, coupon?:Coupon|null, discount?:float|null}  $data
     */
    public function create(array $data, ?int $createdBy = null): Invoice
    {
        return DB::transaction(function () use ($data, $createdBy) {
            $gym = tenant()->gym();
            $invoice = Invoice::create([
                'player_id' => $data['player_id'] ?? null,
                'membership_id' => $data['membership_id'] ?? null,
                'status' => 'draft',
                'due_date' => $data['due_date'] ?? now()->addDays(7)->toDateString(),
                'currency' => strtoupper($data['currency'] ?? $gym?->currency ?? 'USD'),
                'coupon_id' => isset($data['coupon']) ? $data['coupon']->id : null,
                'tax_percent' => (float) settings('payments.tax_percent', 0),
                'notes' => $data['notes'] ?? null,
                'provider' => $data['provider'] ?? null,
                'created_by' => $createdBy,
            ]);

            $this->syncItems($invoice, $data['items']);
            $this->recalculate($invoice, $data['discount'] ?? null);

            if (($data['status'] ?? 'draft') === 'open') {
                $this->finalize($invoice);
            }

            return $invoice->fresh(['items']);
        });
    }

    /** Invoice for one membership billing period. */
    public function forMembership(Membership $membership, MembershipPlan $plan, ?Coupon $coupon = null, float $discount = 0.0, ?int $createdBy = null, string $provider = 'manual'): Invoice
    {
        return $this->create([
            'player_id' => $membership->player_id,
            'membership_id' => $membership->id,
            'currency' => $membership->currency,
            'due_date' => now()->toDateString(),
            'coupon' => $coupon,
            'discount' => $discount,
            'provider' => $provider,
            'status' => 'open',
            'items' => [[
                'description' => $plan->getTranslation('name', app()->getLocale(), true) ?: 'Membership',
                'quantity' => 1,
                'unit_price' => (float) $membership->price,
                'itemable_type' => $plan->getMorphClass(),
                'itemable_id' => $plan->id,
            ]],
        ], $createdBy);
    }

    public function updateDraft(Invoice $invoice, array $data): Invoice
    {
        if ($invoice->status !== 'draft') {
            throw ValidationException::withMessages(['status' => [__('billing.invoice_not_draft')]]);
        }

        return DB::transaction(function () use ($invoice, $data) {
            $invoice->fill(array_intersect_key($data, array_flip(['player_id', 'due_date', 'notes', 'currency'])));
            $invoice->save();
            if (isset($data['items'])) {
                $this->syncItems($invoice, $data['items']);
            }
            $this->recalculate($invoice, array_key_exists('discount', $data) ? (float) $data['discount'] : null);

            return $invoice->fresh(['items']);
        });
    }

    public function finalize(Invoice $invoice): Invoice
    {
        return DB::transaction(function () use ($invoice) {
            $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
            if (! $invoice->canTransitionTo('open')) {
                throw ValidationException::withMessages(['status' => [__('billing.invalid_invoice_transition')]]);
            }
            $invoice->forceFill([
                'status' => 'open',
                'number' => $invoice->number ?? $this->nextNumber((int) $invoice->gym_id),
                'issue_date' => now()->toDateString(),
            ])->save();

            return $invoice;
        });
    }

    public function void(Invoice $invoice): Invoice
    {
        if (! $invoice->canTransitionTo('void')) {
            throw ValidationException::withMessages(['status' => [__('billing.invalid_invoice_transition')]]);
        }
        if ((float) $invoice->amount_paid > 0) {
            throw ValidationException::withMessages(['status' => [__('billing.invoice_has_payments')]]);
        }
        $invoice->forceFill(['status' => 'void', 'voided_at' => now()])->save();

        return $invoice;
    }

    public function markUncollectible(Invoice $invoice): Invoice
    {
        if (! $invoice->canTransitionTo('uncollectible')) {
            throw ValidationException::withMessages(['status' => [__('billing.invalid_invoice_transition')]]);
        }
        $invoice->forceFill(['status' => 'uncollectible'])->save();

        return $invoice;
    }

    /** Apply a received amount to a (locked) invoice. Returns true when the invoice became fully paid. */
    public function applyPayment(Invoice $invoice, float $amount): bool
    {
        $paid = round((float) $invoice->amount_paid + $amount, 2);
        $attrs = ['amount_paid' => $paid];
        $becamePaid = false;
        if ($paid + 0.004 >= (float) $invoice->total && $invoice->status !== 'paid') {
            $attrs['status'] = 'paid';
            $attrs['paid_at'] = now();
            $attrs['number'] = $invoice->number ?? $this->nextNumber((int) $invoice->gym_id);
            $attrs['issue_date'] = $invoice->issue_date ?? now()->toDateString();
            $becamePaid = true;
        }
        $invoice->forceFill($attrs)->save();

        return $becamePaid;
    }

    /**
     * Next gap-free number for a gym: prefix (setting payments.invoice_prefix) + zero-padded sequence.
     * Must run inside a transaction; the sequence row is locked FOR UPDATE so concurrent requests serialise.
     */
    public function nextNumber(int $gymId): string
    {
        DB::table('invoice_sequences')->insertOrIgnore(['gym_id' => $gymId, 'last_number' => 0, 'created_at' => now(), 'updated_at' => now()]);
        $row = DB::table('invoice_sequences')->where('gym_id', $gymId)->lockForUpdate()->first();
        $next = (int) $row->last_number + 1;
        DB::table('invoice_sequences')->where('gym_id', $gymId)->update(['last_number' => $next, 'updated_at' => now()]);

        $prefix = (string) settings()->get('payments.invoice_prefix', 'INV-', $gymId);

        return $prefix.str_pad((string) $next, 5, '0', STR_PAD_LEFT);
    }

    private function syncItems(Invoice $invoice, array $items): void
    {
        $invoice->items()->delete();
        foreach ($items as $item) {
            $qty = (float) ($item['quantity'] ?? 1);
            $unit = round((float) ($item['unit_price'] ?? 0), 2);
            $invoice->items()->create([
                'description' => mb_substr((string) $item['description'], 0, 255),
                'quantity' => $qty,
                'unit_price' => $unit,
                'total' => round($qty * $unit, 2),
                'itemable_type' => $item['itemable_type'] ?? null,
                'itemable_id' => $item['itemable_id'] ?? null,
            ]);
        }
    }

    private function recalculate(Invoice $invoice, ?float $discount = null): void
    {
        $subtotal = round((float) $invoice->items()->sum('total'), 2);
        $discount = min($subtotal, round($discount ?? (float) $invoice->discount_total, 2));
        $taxable = max(0, $subtotal - $discount);
        $tax = round($taxable * (float) $invoice->tax_percent / 100, 2);
        $invoice->forceFill([
            'subtotal' => $subtotal,
            'discount_total' => $discount,
            'tax_total' => $tax,
            'total' => round($taxable + $tax, 2),
        ])->save();
    }
}
