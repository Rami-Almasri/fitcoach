<?php

namespace App\Services\Billing\Widgets;

use App\Models\User;
use App\Services\Billing\MembershipReportService;
use App\Services\Dashboard\AuthorizesDashboardWidget;
use App\Services\Dashboard\DashboardWidget;

/** Base for billing admin-dashboard widgets (gym scope only; hidden in platform view or when payments is off). */
abstract class BillingWidget implements AuthorizesDashboardWidget, DashboardWidget
{
    public function __construct(protected MembershipReportService $reports)
    {
    }

    public function canView(User $user): bool
    {
        return tenant()->id() !== null && features()->enabled('payments')
            && ($user->can('memberships.view') || $user->can('payments.view'));
    }

    protected function summary(): array
    {
        $gymId = (int) tenant()->id();
        $key = 'billing.summary.'.$gymId;
        $attrs = request()->attributes;
        if (! $attrs->has($key)) {
            $attrs->set($key, $this->reports->summary($gymId));
        }

        return $attrs->get($key);
    }
}
