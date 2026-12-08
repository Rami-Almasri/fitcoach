<?php

namespace App\Providers;

use App\Services\Billing\Gateways\GatewayManager;
use App\Services\Billing\PlanLimitService;
use App\Services\Billing\Widgets\ActiveMembershipsWidget;
use App\Services\Billing\Widgets\CancelledThisMonthWidget;
use App\Services\Billing\Widgets\ExpiringSoonWidget;
use App\Services\Billing\Widgets\RevenueThisMonthWidget;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

/** Billing + gamification wiring: gateway manager, plan limits, dashboard widgets, webhook rate limit. */
class BillingServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(GatewayManager::class);
        $this->app->singleton(PlanLimitService::class);

        $tag = 'dashboard.admin.widgets';
        if (class_exists(\App\Services\Dashboard\AdminDashboardService::class)) {
            $tag = \App\Services\Dashboard\AdminDashboardService::TAG;
        }
        if (interface_exists(\App\Services\Dashboard\DashboardWidget::class)) {
            $this->app->tag([
                RevenueThisMonthWidget::class,
                ActiveMembershipsWidget::class,
                CancelledThisMonthWidget::class,
                ExpiringSoonWidget::class,
            ], $tag);
        }
    }

    public function boot(): void
    {
        RateLimiter::for('webhooks', fn (Request $request) => Limit::perMinute(300)->by('webhooks:'.$request->ip()));
    }
}
