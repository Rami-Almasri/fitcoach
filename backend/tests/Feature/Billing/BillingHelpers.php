<?php

namespace Tests\Feature\Billing;

use App\Models\Gym;
use App\Models\Membership;
use App\Models\MembershipPlan;
use App\Models\User;
use App\Services\Billing\MembershipService;

trait BillingHelpers
{
    protected function plan(Gym $gym, array $attrs = []): MembershipPlan
    {
        return $this->inGym($gym, fn () => MembershipPlan::create($attrs + [
            'name' => ['en' => 'Monthly', 'ar' => 'شهري'],
            'price' => 100,
            'currency' => 'USD',
            'billing_interval' => 'month',
            'interval_count' => 1,
            'is_public' => true,
            'is_active' => true,
            'self_cancel_allowed' => true,
        ]));
    }

    /** @return array{membership: Membership, invoice: \App\Models\Invoice, payment: \App\Models\Payment|null} */
    protected function assign(Gym $gym, User $playerUser, MembershipPlan $plan, string $mode = 'manual', array $opts = []): array
    {
        return $this->inGym($gym, fn () => app(MembershipService::class)->assign($playerUser->player, $plan, $opts + ['payment_mode' => $mode]));
    }
}
