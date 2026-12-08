<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Billing\MembershipPlanResource;
use App\Models\Gym;
use App\Models\MembershipPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public pricing page: GET /public/membership-plans?gym=iron-house (tenant resolved from the slug here). */
class PublicMembershipPlanController extends ApiController
{
    public function __invoke(Request $request): JsonResponse
    {
        $request->validate(['gym' => ['required', 'string', 'max:120']]);
        $gym = Gym::where('slug', $request->query('gym'))->first();
        if (! $gym || ! $gym->isOperational() || ! features()->enabled('payments', $gym->id)) {
            return $this->error(__('api.not_found'), 404);
        }

        $plans = tenant()->runAs($gym->id, fn () => MembershipPlan::query()
            ->where('is_public', true)->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')
            ->limit(100)->get());

        return $this->success([
            'gym' => ['id' => $gym->id, 'name' => $gym->name, 'slug' => $gym->slug, 'currency' => $gym->currency],
            'plans' => MembershipPlanResource::collection($plans)->resolve($request),
        ]);
    }
}
