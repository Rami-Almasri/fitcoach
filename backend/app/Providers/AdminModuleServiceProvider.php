<?php

namespace App\Providers;

use App\Console\Commands\HeartbeatCommand;
use App\Services\Admin\CoachStatsService;
use App\Services\Admin\CustomFieldService;
use App\Services\Dashboard\AdminDashboardService;
use App\Services\Dashboard\Widgets\Admin\AlertsWidget;
use App\Services\Dashboard\Widgets\Admin\PendingActionsWidget;
use App\Services\Dashboard\Widgets\Admin\PlayersGrowthWidget;
use App\Services\Dashboard\Widgets\Admin\RecentActivityWidget;
use App\Services\Dashboard\Widgets\Admin\TotalsWidget;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

/**
 * Admin / people module wiring: extensible services, dashboard widgets, platform gate, commands.
 *
 * Other modules add admin dashboard widgets from their own provider:
 *   $this->app->tag([RevenueWidget::class], AdminDashboardService::TAG);
 * and coach stats:
 *   $this->app->afterResolving(CoachStatsService::class, fn ($s) => $s->extend('workouts', fn ($coach) => ...));
 */
class AdminModuleServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(CoachStatsService::class);
        $this->app->singleton(CustomFieldService::class);

        $this->app->tag([
            TotalsWidget::class,
            PlayersGrowthWidget::class,
            RecentActivityWidget::class,
            PendingActionsWidget::class,
            AlertsWidget::class,
        ], AdminDashboardService::TAG);
    }

    public function boot(): void
    {
        // Platform-operator-only actions. Nobody passes this ability except super admins
        // (who are granted everything by the Gate::before in AppServiceProvider).
        Gate::define('admin.platform', fn () => false);

        if ($this->app->runningInConsole()) {
            $this->commands([HeartbeatCommand::class]);
        }
    }
}
