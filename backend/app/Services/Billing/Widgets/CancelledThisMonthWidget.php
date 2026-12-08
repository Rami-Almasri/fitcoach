<?php

namespace App\Services\Billing\Widgets;

class CancelledThisMonthWidget extends BillingWidget
{
    public function key(): string
    {
        return 'billing_cancelled_this_month';
    }

    public function data(): mixed
    {
        return ['count' => $this->summary()['cancelled_this_month']];
    }
}
