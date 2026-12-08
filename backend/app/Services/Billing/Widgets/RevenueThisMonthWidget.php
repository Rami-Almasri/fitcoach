<?php

namespace App\Services\Billing\Widgets;

class RevenueThisMonthWidget extends BillingWidget
{
    public function key(): string
    {
        return 'billing_revenue_this_month';
    }

    public function data(): mixed
    {
        $s = $this->summary();

        return $s['revenue_this_month'] + ['mrr' => $s['mrr'], 'outstanding' => $s['outstanding']];
    }
}
