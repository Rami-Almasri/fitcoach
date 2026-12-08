<?php

namespace App\Services\Marketplace;

use App\Models\Coach;
use App\Models\CoachPayout;
use App\Models\MarketplaceListing;
use App\Models\ProgramPurchase;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Marketplace purchase lifecycle:
 *   purchase()  → pending ProgramPurchase (+ checkout via App\Contracts\PaymentGateway when the billing module provides one,
 *                 else manual payment instructions; free listings are granted immediately)
 *   markPaid()  → called by the PaymentCompleted listener (payable = program_purchase) or by an admin confirming
 *                 a manual payment → grants access and, when possible, assigns the linked training program.
 */
class MarketplaceService
{
    public const GATEWAY_CONTRACT = 'App\\Contracts\\PaymentGateway';

    public const ASSIGNMENT_SERVICE = 'App\\Services\\Training\\ProgramAssignmentService';

    /** @return array{purchase: ProgramPurchase, payment: array} */
    public function purchase(MarketplaceListing $listing, User $buyer): array
    {
        if ($listing->status !== 'published') {
            throw ValidationException::withMessages(['listing' => [__('cms.listing_unavailable')]]);
        }

        $purchase = DB::transaction(function () use ($listing, $buyer) {
            $paid = ProgramPurchase::where('listing_id', $listing->id)->where('user_id', $buyer->id)
                ->where('status', 'paid')->lockForUpdate()->exists();
            if ($paid) {
                throw ValidationException::withMessages(['listing' => [__('cms.already_purchased')]]);
            }

            $pending = ProgramPurchase::where('listing_id', $listing->id)->where('user_id', $buyer->id)
                ->where('status', 'pending')->first();
            if ($pending) {
                return $pending;
            }

            return ProgramPurchase::create([
                'listing_id' => $listing->id,
                'user_id' => $buyer->id,
                'player_id' => \App\Models\Player::query()->where('user_id', $buyer->id)->value('id'),
                'reference' => 'MP-'.strtoupper(Str::random(10)),
                'price' => $listing->price,
                'currency' => $listing->currency,
                'status' => 'pending',
            ]);
        });

        if ((float) $purchase->price <= 0) {
            $this->markPaid($purchase);

            return ['purchase' => $purchase->fresh(), 'payment' => ['mode' => 'free']];
        }

        $checkout = $this->gatewayCheckout($purchase, $listing, $buyer);
        if ($checkout) {
            return ['purchase' => $purchase->fresh(), 'payment' => ['mode' => 'gateway'] + $checkout];
        }

        return ['purchase' => $purchase->fresh(), 'payment' => [
            'mode' => 'manual',
            'reference' => $purchase->reference,
            'amount' => (string) $purchase->price,
            'currency' => $purchase->currency,
            'instructions' => settings()->get('marketplace.manual_payment_instructions'),
        ]];
    }

    /**
     * Delegate checkout to the billing module when a non-manual gateway (e.g. Stripe) is configured:
     * creates an open invoice carrying the marker "program_purchase:{id}" and starts the gateway checkout.
     * The PaymentCompleted listener maps the paid invoice back to the purchase. Never throws.
     */
    private function gatewayCheckout(ProgramPurchase $purchase, MarketplaceListing $listing, User $buyer): ?array
    {
        $manager = 'App\Services\Billing\Gateways\GatewayManager';
        $invoices = 'App\Services\Billing\InvoiceService';
        $intent = 'App\Services\Billing\Gateways\Data\PayableIntent';
        if (! interface_exists(self::GATEWAY_CONTRACT) || ! class_exists($manager) || ! class_exists($invoices) || ! class_exists($intent)) {
            return null;
        }
        try {
            $gateway = app($manager)->forGym($purchase->gym_id);
            if ($gateway->key() === 'manual' || ! $gateway->isAvailable()) {
                return null;
            }
            $invoice = app($invoices)->create([
                'player_id' => $purchase->player_id,
                'currency' => $purchase->currency,
                'items' => [['description' => mb_substr((string) $listing->title, 0, 200), 'quantity' => 1, 'unit_price' => (float) $purchase->price, 'itemable_type' => 'program_purchase', 'itemable_id' => $purchase->id]],
                'notes' => self::invoiceMarker($purchase),
                'provider' => $gateway->key(),
                'status' => 'open',
            ], $buyer->id);
            $session = $gateway->createCheckout($intent::fromInvoice($invoice, null, $buyer->email));

            return $session->url ? ['checkout_url' => $session->url, 'provider' => $session->provider, 'invoice_id' => $invoice->id] : null;
        } catch (\Throwable $e) {
            Log::warning('Marketplace gateway checkout failed; falling back to manual payment', ['purchase' => $purchase->id, 'error' => $e->getMessage()]);

            return null;
        }
    }

    public static function invoiceMarker(ProgramPurchase $purchase): string
    {
        return 'program_purchase:'.$purchase->id;
    }

    /** Payment confirmed → paid + access + (optional) program assignment. Idempotent. */
    public function markPaid(ProgramPurchase $purchase, ?int $paymentId = null): ProgramPurchase
    {
        DB::transaction(function () use ($purchase, $paymentId) {
            $purchase = ProgramPurchase::withoutGymScope()->lockForUpdate()->findOrFail($purchase->id);
            if ($purchase->status === 'paid') {
                return;
            }
            $alreadyOwned = ProgramPurchase::withoutGymScope()->where('paid_key', $purchase->listing_id.':'.$purchase->user_id)->exists();
            if ($alreadyOwned) {
                throw ValidationException::withMessages(['purchase' => [__('cms.already_purchased')]]);
            }
            $purchase->forceFill([
                'status' => 'paid',
                'payment_id' => $paymentId ?? $purchase->payment_id,
                'purchased_at' => now(),
                'access_granted_at' => now(),
                'paid_key' => $purchase->listing_id.':'.$purchase->user_id,
            ])->save();
            MarketplaceListing::withoutGymScope()->whereKey($purchase->listing_id)->increment('sales_count');
        });

        $purchase->refresh();
        $this->assignProgram($purchase);

        return $purchase;
    }

    public function refund(ProgramPurchase $purchase): void
    {
        DB::transaction(function () use ($purchase) {
            if ($purchase->status !== 'paid') {
                return;
            }
            $purchase->forceFill(['status' => 'refunded', 'paid_key' => null, 'access_granted_at' => null])->save();
            MarketplaceListing::withoutGymScope()->whereKey($purchase->listing_id)->where('sales_count', '>', 0)->decrement('sales_count');
        });
    }

    /**
     * If the training module provides ProgramAssignmentService and the listing links a program, assign it to the buyer.
     * Arguments are matched to the service's `assign` signature by type (Program, Player, User, array options, date).
     */
    public function assignProgram(ProgramPurchase $purchase): void
    {
        try {
            $listing = MarketplaceListing::withoutGymScope()->find($purchase->listing_id);
            $programClass = 'App\\Models\\Program';
            if (! $listing?->program_id || ! class_exists(self::ASSIGNMENT_SERVICE) || ! class_exists($programClass) || ! $purchase->player_id) {
                return;
            }
            tenant()->runAs($purchase->gym_id, function () use ($listing, $purchase, $programClass) {
                $program = $programClass::query()->find($listing->program_id);
                $player = \App\Models\Player::query()->find($purchase->player_id);
                $service = app(self::ASSIGNMENT_SERVICE);
                if (! $program || ! $player || ! method_exists($service, 'assign')) {
                    return;
                }
                $args = [];
                foreach ((new \ReflectionMethod($service, 'assign'))->getParameters() as $param) {
                    $type = $param->getType() instanceof \ReflectionNamedType ? $param->getType()->getName() : null;
                    $args[] = match (true) {
                        $type === $programClass => $program,
                        $type === \App\Models\Player::class => $player,
                        $type === User::class => User::query()->find(\App\Models\Coach::query()->whereKey($listing->coach_id)->value('user_id')) ?? $purchase->user()->first(),
                        $type === 'array' => ['start_date' => now()->toDateString(), 'notes' => 'Marketplace purchase '.$purchase->reference],
                        in_array($type, [\DateTimeInterface::class, \Carbon\Carbon::class, \Illuminate\Support\Carbon::class, \Carbon\CarbonInterface::class], true) => now(),
                        $type === 'string' && str_contains($param->getName(), 'date') => now()->toDateString(),
                        $param->isDefaultValueAvailable() => $param->getDefaultValue(),
                        $param->allowsNull() => null,
                        default => throw new \RuntimeException('Unsupported assign() parameter: '.$param->getName()),
                    };
                }
                $assignment = $service->assign(...$args);
                if (is_object($assignment) && isset($assignment->id)) {
                    $purchase->forceFill(['program_assignment_id' => $assignment->id])->saveQuietly();
                }
            });
        } catch (\Throwable $e) {
            Log::warning('Marketplace program assignment skipped', ['purchase' => $purchase->id, 'error' => $e->getMessage()]);
        }
    }

    /** Coach revenue: gross, platform fee, net, by-month breakdown, payouts and balance. */
    public function revenue(Coach $coach, ?string $from = null, ?string $to = null): array
    {
        $feePercent = (float) settings()->get('marketplace.platform_fee_percent', 15);
        $base = ProgramPurchase::query()->where('status', 'paid')
            ->whereHas('listing', fn ($q) => $q->withTrashed()->where('coach_id', $coach->id))
            ->when($from, fn ($q) => $q->whereDate('purchased_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('purchased_at', '<=', $to));

        $gross = (float) (clone $base)->sum('price');
        $sales = (clone $base)->count();
        $fee = round($gross * $feePercent / 100, 2);
        $net = round($gross - $fee, 2);

        $monthly = (clone $base)->selectRaw("DATE_FORMAT(purchased_at, '%Y-%m') as period, COUNT(*) as sales, SUM(price) as gross")
            ->groupBy('period')->orderByDesc('period')->limit(24)->get()
            ->map(fn ($r) => [
                'period' => $r->period,
                'sales' => (int) $r->sales,
                'gross' => round((float) $r->gross, 2),
                'fee' => round((float) $r->gross * $feePercent / 100, 2),
                'net' => round((float) $r->gross * (1 - $feePercent / 100), 2),
            ])->values();

        $byListing = (clone $base)->selectRaw('listing_id, COUNT(*) as sales, SUM(price) as gross')->groupBy('listing_id')->get();
        $titles = MarketplaceListing::withTrashed()->whereIn('id', $byListing->pluck('listing_id'))->get()->keyBy('id');

        $payouts = CoachPayout::query()->where('coach_id', $coach->id)->orderByDesc('period')->limit(50)->get();
        $paidOut = (float) $payouts->where('status', 'paid')->sum('amount');
        $pendingPayouts = (float) $payouts->where('status', 'pending')->sum('amount');

        return [
            'currency' => tenant()->gym()?->currency,
            'platform_fee_percent' => $feePercent,
            'sales_count' => $sales,
            'gross' => round($gross, 2),
            'platform_fee' => $fee,
            'net' => $net,
            'paid_out' => round($paidOut, 2),
            'pending_payouts' => round($pendingPayouts, 2),
            'balance' => round($net - $paidOut - $pendingPayouts, 2),
            'by_month' => $monthly,
            'by_listing' => $byListing->map(fn ($r) => [
                'listing_id' => $r->listing_id,
                'title' => $titles[$r->listing_id]->title ?? null,
                'sales' => (int) $r->sales,
                'gross' => round((float) $r->gross, 2),
            ])->values(),
            'payouts' => $payouts->map(fn ($p) => [
                'id' => $p->id,
                'period' => $p->period,
                'amount' => (string) $p->amount,
                'currency' => $p->currency,
                'status' => $p->status,
                'paid_at' => $p->paid_at?->toIso8601String(),
                'reference' => $p->reference,
            ])->values(),
        ];
    }
}
