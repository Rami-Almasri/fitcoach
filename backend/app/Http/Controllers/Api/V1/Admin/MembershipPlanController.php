<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Billing\MembershipPlanRequest;
use App\Http\Resources\Billing\MembershipPlanResource;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MembershipPlanController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(MembershipPlan::query()->withCount(['memberships as active_memberships_count' => fn ($q) => $q->whereIn('status', Membership::LIVE)]), $request)
            ->search(['name'])
            ->filters(['is_active' => 'bool', 'is_public' => 'bool', 'billing_interval' => 'exact'])
            ->sorts(['sort_order', 'price', 'created_at'], default: 'sort_order')
            ->withTrashed($request->boolean('archived') || $request->boolean('trashed'));

        return $this->paginated($q->paginate(), MembershipPlanResource::class);
    }

    public function store(MembershipPlanRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['currency'] ??= tenant()->gym()?->currency ?? 'USD';
        $data['sort_order'] ??= (int) MembershipPlan::max('sort_order') + 1;
        $plan = MembershipPlan::create($data);

        return $this->created(MembershipPlanResource::make($plan));
    }

    public function show(int $id): JsonResponse
    {
        $plan = MembershipPlan::withTrashed()
            ->withCount(['memberships as active_memberships_count' => fn ($q) => $q->whereIn('status', Membership::LIVE)])
            ->findOrFail($id);

        return $this->success(MembershipPlanResource::make($plan));
    }

    public function update(MembershipPlanRequest $request, int $id): JsonResponse
    {
        $membershipPlan = MembershipPlan::findOrFail($id);
        $membershipPlan->update($request->validated());

        return $this->success(MembershipPlanResource::make($membershipPlan->fresh()), __('api.updated'));
    }

    /** Archive (soft delete). Existing memberships keep referencing the plan. */
    public function destroy(int $id): JsonResponse
    {
        $membershipPlan = MembershipPlan::findOrFail($id);
        $membershipPlan->forceFill(['is_active' => false])->save();
        $membershipPlan->delete();

        return $this->noContent();
    }

    public function restore(int $id): JsonResponse
    {
        $plan = MembershipPlan::onlyTrashed()->findOrFail($id);
        $plan->restore();

        return $this->success(MembershipPlanResource::make($plan->fresh()), __('api.restored'));
    }

    /** Body: {ids: [3, 1, 2]} — new display order. */
    public function reorder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['integer', 'distinct', \App\Rules\BelongsToTenant::for(MembershipPlan::class)],
        ]);
        DB::transaction(function () use ($data) {
            foreach ($data['ids'] as $i => $id) {
                MembershipPlan::whereKey($id)->update(['sort_order' => $i]);
            }
        });

        return $this->success(null, __('api.saved'));
    }
}
