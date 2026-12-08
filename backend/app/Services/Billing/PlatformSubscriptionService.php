<?php

namespace App\Services\Billing;

use App\Models\Feature;
use App\Models\Gym;
use App\Models\GymSubscription;
use App\Models\PlatformPlan;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** Platform → gym SaaS subscriptions (super admin). Syncs plan modules into gym feature flags. */
class PlatformSubscriptionService
{
    public function assign(Gym $gym, PlatformPlan $plan, array $data = []): GymSubscription
    {
        return DB::transaction(function () use ($gym, $plan, $data) {
            $status = $data['status'] ?? ($plan->trial_days > 0 ? 'trial' : 'active');
            $start = isset($data['current_period_start']) ? Carbon::parse($data['current_period_start']) : now();
            $periodEnd = isset($data['current_period_end'])
                ? Carbon::parse($data['current_period_end'])
                : ($plan->interval === 'year' ? $start->copy()->addYearNoOverflow() : $start->copy()->addMonthNoOverflow());

            $sub = GymSubscription::updateOrCreate(['gym_id' => $gym->id], [
                'platform_plan_id' => $plan->id,
                'status' => $status,
                'trial_ends_at' => $status === 'trial' ? ($data['trial_ends_at'] ?? $start->copy()->addDays(max(1, $plan->trial_days))) : null,
                'current_period_start' => $start,
                'current_period_end' => $periodEnd,
                'cancelled_at' => $status === 'cancelled' ? now() : null,
                'provider' => $data['provider'] ?? 'manual',
                'provider_customer_id' => $data['provider_customer_id'] ?? null,
                'provider_subscription_id' => $data['provider_subscription_id'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            $this->syncModules($gym, $plan);
            audit('gym_subscription.assigned', $sub, ['platform_plan_id' => $plan->id, 'status' => $status]);

            return $sub->fresh('plan');
        });
    }

    /**
     * Plan included_modules → gym_features: listed modules enabled, other catalogue modules disabled.
     * A plan with an empty included_modules list leaves the gym's features untouched.
     */
    public function syncModules(Gym $gym, PlatformPlan $plan): void
    {
        $included = array_values(array_filter($plan->included_modules ?? []));
        if (empty($included)) {
            return;
        }
        $values = Feature::pluck('key')->mapWithKeys(fn ($key) => [$key => in_array($key, $included, true)])->all();
        features()->setForGym($gym->id, $values);
    }
}
