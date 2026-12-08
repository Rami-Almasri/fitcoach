<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Models\MembershipPlan;
use App\Rules\BelongsToTenant;
use App\Services\Billing\CouponService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** POST /coupons/validate {code, plan_id, player_id?} → discount breakdown (422 when not usable). */
class CouponValidationController extends ApiController
{
    public function __invoke(Request $request, CouponService $coupons): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'plan_id' => ['required', 'integer', BelongsToTenant::for(MembershipPlan::class, fn ($q) => $q->where('is_active', true))],
            'player_id' => ['nullable', 'integer'],
        ]);
        $user = $request->user();
        // Players are always checked against their own usage; staff may pass player_id.
        $playerId = \App\Models\Player::where('user_id', $user->id)->value('id') ??($user->can('memberships.manage') ? ($data['player_id'] ?? null) : null);
        $plan = MembershipPlan::findOrFail($data['plan_id']);

        return $this->success($coupons->validate($data['code'], $plan, $playerId));
    }
}
