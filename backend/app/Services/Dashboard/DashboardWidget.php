<?php

namespace App\Services\Dashboard;

/**
 * A dashboard block. Modules register implementations with a container tag:
 *
 *   // in a module service provider register():
 *   $this->app->tag([MyRevenueWidget::class], AdminDashboardService::TAG);
 *
 * data() runs in the request's tenant context (tenant()->id() is null for platform view).
 * Implement AuthorizesDashboardWidget to restrict visibility (e.g. by permission).
 */
interface DashboardWidget
{
    /** Unique key used in the response (`widgets.<key>`). */
    public function key(): string;

    /** JSON-serializable payload. Keep it cheap (aggregate queries only). */
    public function data(): mixed;
}
