<?php

namespace App\Http\Controllers\Api\V1\Player;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Billing\InvoiceResource;
use App\Http\Resources\Billing\MembershipPlanResource;
use App\Http\Resources\Billing\MembershipResource;
use App\Http\Resources\Billing\PaymentResource;
use App\Models\Invoice;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Payment;
use App\Models\Player;
use App\Rules\BelongsToTenant;
use App\Services\Billing\CheckoutService;
use App\Services\Billing\MembershipService;
use App\Http\Controllers\Api\V1\Admin\InvoiceController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

/** Player portal: own membership page, self-checkout, self-cancel, own invoices. */
class PlayerMembershipController extends ApiController
{
    public function __construct(private MembershipService $memberships)
    {
    }

    /** GET /player/membership → {current, history[], payments[], invoices[], available_plans[]} */
    public function show(Request $request): JsonResponse
    {
        $player = $this->player($request);
        $current = $this->memberships->currentFor($player);

        $history = Membership::with(['plan', 'coupon'])->where('player_id', $player->id)
            ->when($current, fn ($q) => $q->whereKeyNot($current->id))
            ->latest('id')->limit(20)->get();
        $payments = Payment::with('invoice')->where('player_id', $player->id)->latest('id')->limit(20)->get();
        $invoices = Invoice::with('items')->where('player_id', $player->id)->where('status', '!=', 'draft')->latest('id')->limit(20)->get();
        $plans = MembershipPlan::where('is_public', true)->where('is_active', true)->orderBy('sort_order')->limit(50)->get();

        return $this->success([
            'current' => $current ? MembershipResource::make($current)->resolve($request) : null,
            'can_self_cancel' => $current && $current->plan?->self_cancel_allowed && ! $current->cancel_at_period_end
                && in_array($current->status, ['active', 'trial', 'past_due'], true),
            'history' => MembershipResource::collection($history)->resolve($request),
            'payments' => PaymentResource::collection($payments)->resolve($request),
            'invoices' => InvoiceResource::collection($invoices)->resolve($request),
            'available_plans' => MembershipPlanResource::collection($plans)->resolve($request),
        ]);
    }

    /** POST /player/membership/cancel — always at period end; only if the plan allows it. */
    public function cancel(Request $request): JsonResponse
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:500']]);
        $player = $this->player($request);
        $current = $this->memberships->currentFor($player);
        if (! $current || ! in_array($current->status, ['active', 'trial', 'past_due'], true)) {
            throw ValidationException::withMessages(['membership' => [__('billing.no_membership')]]);
        }
        if (! $current->plan?->self_cancel_allowed) {
            return $this->error(__('billing.self_cancel_not_allowed'), 403);
        }
        $m = $this->memberships->cancel($current, false, $data['reason'] ?? null, $request->user());

        return $this->success(MembershipResource::make($m->fresh(['plan', 'coupon'])), __('api.saved'));
    }

    /** POST /player/checkout {plan_id, coupon_code?} */
    public function checkout(Request $request, CheckoutService $checkout): JsonResponse
    {
        $data = $request->validate([
            'plan_id' => ['required', 'integer', BelongsToTenant::for(MembershipPlan::class)],
            'coupon_code' => ['nullable', 'string', 'max:40'],
        ]);
        $player = $this->player($request);
        $result = $checkout->start($player, MembershipPlan::findOrFail($data['plan_id']), $data['coupon_code'] ?? null, $request->user());

        return $this->created([
            'membership' => MembershipResource::make($result['membership'])->resolve($request),
            'invoice' => InvoiceResource::make($result['invoice'])->resolve($request),
            'checkout' => $result['checkout']?->toArray(),
        ]);
    }

    public function invoices(Request $request): JsonResponse
    {
        $player = $this->player($request);
        $page = Invoice::with('items')->where('player_id', $player->id)->where('status', '!=', 'draft')
            ->latest('id')->paginate(max(1, min(100, (int) $request->query('per_page', 20))));

        return $this->paginated($page, InvoiceResource::class);
    }

    public function invoice(Request $request, int $id): JsonResponse
    {
        return $this->success(InvoiceResource::make($this->ownInvoice($request, $id)));
    }

    public function printInvoice(Request $request, int $id): Response
    {
        return InvoiceController::renderPrint($this->ownInvoice($request, $id));
    }

    private function ownInvoice(Request $request, int $id): Invoice
    {
        $player = $this->player($request);

        return Invoice::with(['items', 'coupon', 'player.user', 'payments'])
            ->where('player_id', $player->id)->where('status', '!=', 'draft')->findOrFail($id);
    }

    private function player(Request $request): Player
    {
        return Player::where('user_id', $request->user()->id)->firstOrFail();
    }
}
