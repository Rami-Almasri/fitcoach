<?php

namespace App\Services\Billing;

use App\Models\Coach;
use App\Models\Gym;
use App\Models\GymSubscription;
use App\Models\Player;
use Illuminate\Validation\ValidationException;

/**
 * SaaS plan limits for a gym (platform → gym layer). Other modules call, before creating a coach/player:
 *
 *   app(\App\Services\Billing\PlanLimitService::class)->assertCanAdd($gym, 'players');   // throws 422
 *   app(\App\Services\Billing\PlanLimitService::class)->canAdd($gymId, 'coaches');        // bool
 *
 * A gym without a (live) subscription, or a plan limit of NULL, is unlimited.
 */
class PlanLimitService
{
    public const RESOURCES = ['coaches', 'players'];

    public function limit(Gym|int $gym, string $resource): ?int
    {
        $this->guard($resource);
        $sub = $this->subscription($gym);
        if (! $sub || ! $sub->enforcesLimits() || ! $sub->plan) {
            return null;
        }

        return $resource === 'coaches' ? $sub->plan->max_coaches : $sub->plan->max_players;
    }

    public function usage(Gym|int $gym, string $resource): int
    {
        $this->guard($resource);
        $gymId = $gym instanceof Gym ? $gym->id : $gym;
        $model = $resource === 'coaches' ? Coach::class : Player::class;

        return $model::withoutGymScope()->where('gym_id', $gymId)->whereNull('deleted_at')
            ->when($resource === 'players', fn ($q) => $q->where('status', '!=', 'lead'))
            ->count();
    }

    public function remaining(Gym|int $gym, string $resource): ?int
    {
        $limit = $this->limit($gym, $resource);

        return $limit === null ? null : max(0, $limit - $this->usage($gym, $resource));
    }

    public function canAdd(Gym|int $gym, string $resource, int $count = 1): bool
    {
        $remaining = $this->remaining($gym, $resource);

        return $remaining === null || $remaining >= $count;
    }

    /** @throws ValidationException (422, key "plan_limit") */
    public function assertCanAdd(Gym|int $gym, string $resource, int $count = 1): void
    {
        if (! $this->canAdd($gym, $resource, $count)) {
            throw ValidationException::withMessages([
                'plan_limit' => [__('billing.plan_limit_reached', ['resource' => $resource, 'limit' => $this->limit($gym, $resource)])],
            ]);
        }
    }

    /** Snapshot used by the admin UI. */
    public function summary(Gym|int $gym): array
    {
        return collect(self::RESOURCES)->mapWithKeys(fn ($r) => [$r => [
            'limit' => $this->limit($gym, $r),
            'used' => $this->usage($gym, $r),
            'remaining' => $this->remaining($gym, $r),
        ]])->all();
    }

    private function subscription(Gym|int $gym): ?GymSubscription
    {
        $gymId = $gym instanceof Gym ? $gym->id : $gym;

        return GymSubscription::with('plan')->where('gym_id', $gymId)->first();
    }

    private function guard(string $resource): void
    {
        if (! in_array($resource, self::RESOURCES, true)) {
            throw new \InvalidArgumentException("Unknown plan-limited resource [{$resource}].");
        }
    }
}
