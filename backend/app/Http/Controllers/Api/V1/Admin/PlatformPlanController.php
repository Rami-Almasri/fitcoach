<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Billing\PlatformPlanRequest;
use App\Http\Resources\Billing\GymSubscriptionResource;
use App\Http\Resources\Billing\PlatformPlanResource;
use App\Models\Gym;
use App\Models\GymSubscription;
use App\Models\PlatformPlan;
use App\Services\Billing\PlanLimitService;
use App\Services\Billing\PlatformSubscriptionService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** SaaS platform billing — super admin only (enforced per action). */
class PlatformPlanController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $this->guard($request);
        $q = ListQuery::for(PlatformPlan::query()->withCount('subscriptions'), $request)
            ->search(['slug', 'name'])
            ->filters(['is_active' => 'bool', 'interval' => 'exact'])
            ->sorts(['sort_order', 'price', 'created_at'], default: 'sort_order')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($q->paginate(), PlatformPlanResource::class);
    }

    public function store(PlatformPlanRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['currency'] = strtoupper($data['currency'] ?? 'USD');

        return $this->created(PlatformPlanResource::make(PlatformPlan::create($data)));
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $this->guard($request);

        return $this->success(PlatformPlanResource::make(PlatformPlan::withCount('subscriptions')->withTrashed()->findOrFail($id)));
    }

    public function update(PlatformPlanRequest $request, int $id): JsonResponse
    {
        $plan = PlatformPlan::findOrFail($id);
        $data = $request->validated();
        if (isset($data['currency'])) {
            $data['currency'] = strtoupper($data['currency']);
        }
        $plan->update($data);

        // Re-sync modules for gyms on this plan when the module list changed.
        if (array_key_exists('included_modules', $data)) {
            $service = app(PlatformSubscriptionService::class);
            GymSubscription::with('gym')->where('platform_plan_id', $plan->id)->get()
                ->each(fn ($s) => $s->gym && $service->syncModules($s->gym, $plan));
        }

        return $this->success(PlatformPlanResource::make($plan->fresh()), __('api.updated'));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->guard($request);
        $plan = PlatformPlan::findOrFail($id);
        $plan->forceFill(['is_active' => false])->save();
        $plan->delete();

        return $this->noContent();
    }

    public function showSubscription(Request $request, int $gym): JsonResponse
    {
        $this->guard($request);
        $gymModel = Gym::findOrFail($gym);
        $sub = GymSubscription::with('plan')->where('gym_id', $gymModel->id)->first();

        return $this->success([
            'subscription' => $sub ? GymSubscriptionResource::make($sub)->resolve($request) : null,
            'limits' => app(PlanLimitService::class)->summary($gymModel),
        ]);
    }

    public function updateSubscription(Request $request, int $gym, PlatformSubscriptionService $service): JsonResponse
    {
        $this->guard($request);
        $gymModel = Gym::findOrFail($gym);
        $data = $request->validate([
            'platform_plan_id' => ['required', 'integer', Rule::exists('platform_plans', 'id')->whereNull('deleted_at')],
            'status' => ['nullable', Rule::in(GymSubscription::STATUSES)],
            'trial_ends_at' => ['nullable', 'date'],
            'current_period_start' => ['nullable', 'date'],
            'current_period_end' => ['nullable', 'date', 'after:current_period_start'],
            'provider' => ['nullable', 'string', 'in:manual,stripe'],
            'provider_customer_id' => ['nullable', 'string', 'max:191'],
            'provider_subscription_id' => ['nullable', 'string', 'max:191'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $sub = $service->assign($gymModel, PlatformPlan::findOrFail($data['platform_plan_id']), $data);

        return $this->success([
            'subscription' => GymSubscriptionResource::make($sub)->resolve($request),
            'limits' => app(PlanLimitService::class)->summary($gymModel),
        ], __('api.saved'));
    }

    private function guard(Request $request): void
    {
        abort_unless((bool) $request->user()?->is_super_admin, 403);
    }
}
