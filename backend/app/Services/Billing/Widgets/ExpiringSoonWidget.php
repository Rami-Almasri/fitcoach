<?php

namespace App\Services\Billing\Widgets;

class ExpiringSoonWidget extends BillingWidget
{
    public function key(): string
    {
        return 'billing_expiring_soon';
    }

    public function data(): mixed
    {
        $s = $this->summary();

        return ['count' => $s['expiring_soon'], 'window_days' => $s['expiring_window_days']];
    }
}
