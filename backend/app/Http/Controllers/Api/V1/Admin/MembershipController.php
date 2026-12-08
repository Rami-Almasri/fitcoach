<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Billing\AssignMembershipRequest;
use App\Http\Requests\Billing\MembershipActionRequest;
use App\Http\Resources\Billing\InvoiceResource;
use App\Http\Resources\Billing\MembershipResource;
use App\Http\Resources\Billing\PaymentResource;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\Player;
use App\Services\Billing\MembershipService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MembershipController extends ApiController
{
    public function __construct(private MembershipService $service)
    {
    }

    /** ?filter[status]=active&filter[plan_id]=2&expiring_within=7&search=jordan */
    public function index(Request $request): JsonResponse
    {
        $request->validate(['expiring_within' => ['nullable', 'integer', 'between:1,365']]);

        $q = ListQuery::for(Membership::query()->with(['player.user', 'plan', 'coupon']), $request)
            ->tap(fn ($q) => self::searchPlayer($q, (string) $request->query('search', '')))
            ->filters([
                'status' => 'in',
                'plan_id' => 'exact',
                'player_id' => 'exact',
                'provider' => 'exact',
                'current_period_end' => 'date_range',
                'starts_at' => 'date_range',
            ])
            ->tap(fn ($q) => $request->filled('expiring_within') ? $q->expiringWithin((int) $request->query('expiring_within')) : null)
            ->sorts(['created_at', 'starts_at', 'current_period_end', 'status'], default: '-created_at');

        return $this->paginated($q->paginate(), MembershipResource::class);
    }

    public function show(int $id): JsonResponse
    {
        $m = Membership::with(['player.user', 'plan', 'coupon', 'events' => fn ($q) => $q->latest('id')->limit(100), 'events.user'])->findOrFail($id);

        return $this->success(array_merge(MembershipResource::make($m)->resolve(request()), [
            'invoices' => InvoiceResource::collection($m->invoices()->latest('id')->limit(50)->get())->resolve(request()),
            'payments' => PaymentResource::collection(\App\Models\Payment::with('invoice')
                ->whereIn('invoice_id', $m->invoices()->select('id'))->latest('id')->limit(50)->get())->resolve(request()),
        ]));
    }

    public function store(AssignMembershipRequest $request): JsonResponse
    {
        $data = $request->validated();
        $player = Player::findOrFail($data['player_id']);
        $plan = MembershipPlan::findOrFail($data['plan_id']);
        $data['idempotency_key'] = $request->header('Idempotency-Key');

        $result = $this->service->assign($player, $plan, $data, $request->user());

        return $this->created($this->payload($result));
    }

    public function changePlan(MembershipActionRequest $request, int $id): JsonResponse
    {
        $m = Membership::findOrFail($id);
        $plan = MembershipPlan::findOrFail($request->validated('plan_id'));
        $m = $this->service->changePlan($m, $plan, $request->user(), $request->validated('price'));

        return $this->respond($m);
    }

    public function pause(MembershipActionRequest $request, int $id): JsonResponse
    {
        return $this->respond($this->service->pause(Membership::findOrFail($id), $request->validated('resume_at'), $request->validated('reason'), $request->user()));
    }

    public function resume(Request $request, int $id): JsonResponse
    {
        return $this->respond($this->service->resume(Membership::findOrFail($id), $request->user()));
    }

    public function cancel(MembershipActionRequest $request, int $id): JsonResponse
    {
        return $this->respond($this->service->cancel(Membership::findOrFail($id), (bool) $request->validated('immediately'), $request->validated('reason'), $request->user()));
    }

    public function renew(MembershipActionRequest $request, int $id): JsonResponse
    {
        $data = $request->validated() + ['idempotency_key' => $request->header('Idempotency-Key')];
        $result = $this->service->renew(Membership::findOrFail($id), $data, $request->user());

        return $this->success($this->payload($result), __('api.saved'));
    }

    public function extend(MembershipActionRequest $request, int $id): JsonResponse
    {
        return $this->respond($this->service->extend(Membership::findOrFail($id), (int) $request->validated('days'), $request->validated('reason'), $request->user()));
    }

    /** Search by player name/email (two-level relation, not supported by ListQuery::search). */
    public static function searchPlayer($query, string $term): void
    {
        $term = trim(mb_substr($term, 0, 100));
        if ($term === '') {
            return;
        }
        $like = '%'.addcslashes($term, '%_\\').'%';
        $query->whereHas('player.user', fn ($u) => $u->where(fn ($w) => $w->where('first_name', 'like', $like)
            ->orWhere('last_name', 'like', $like)->orWhere('email', 'like', $like)->orWhere('name', 'like', $like)));
    }

    private function respond(Membership $m): JsonResponse
    {
        return $this->success(MembershipResource::make($m->fresh(['player.user', 'plan', 'coupon'])), __('api.saved'));
    }

    private function payload(array $result): array
    {
        return [
            'membership' => MembershipResource::make($result['membership']->fresh(['player.user', 'plan', 'coupon']))->resolve(request()),
            'invoice' => $result['invoice'] ? InvoiceResource::make($result['invoice'])->resolve(request()) : null,
            'payment' => $result['payment'] ? PaymentResource::make($result['payment'])->resolve(request()) : null,
        ];
    }
}
