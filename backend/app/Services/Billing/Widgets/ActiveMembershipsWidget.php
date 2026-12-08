<?php

namespace App\Services\Billing\Widgets;

class ActiveMembershipsWidget extends BillingWidget
{
    public function key(): string
    {
        return 'billing_active_memberships';
    }

    public function data(): mixed
    {
        $s = $this->summary();

        return ['count' => $s['active_memberships'], 'past_due' => $s['past_due_memberships']];
    }
}
