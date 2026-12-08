<?php

namespace App\Services\Dashboard;

use App\Models\User;
use Illuminate\Contracts\Container\Container;
use Illuminate\Support\Facades\Log;

/**
 * Builds the admin dashboard from every widget tagged `dashboard.admin.widgets`.
 * A failing widget is reported and returned as null instead of breaking the dashboard.
 */
class AdminDashboardService
{
    public const TAG = 'dashboard.admin.widgets';

    public function __construct(private Container $container)
    {
    }

    /** @return iterable<DashboardWidget> */
    public function widgets(): iterable
    {
        return $this->container->tagged(self::TAG);
    }

    public function build(User $user, ?array $only = null): array
    {
        $widgets = [];
        foreach ($this->widgets() as $widget) {
            if (! $widget instanceof DashboardWidget) {
                continue;
            }
            $key = $widget->key();
            if ($only !== null && ! in_array($key, $only, true)) {
                continue;
            }
            if ($widget instanceof AuthorizesDashboardWidget && ! $widget->canView($user)) {
                continue;
            }
            try {
                $widgets[$key] = $widget->data();
            } catch (\Throwable $e) {
                Log::warning('Dashboard widget failed', ['widget' => $key, 'error' => $e->getMessage()]);
                report($e);
                $widgets[$key] = null;
            }
        }

        return [
            'scope' => tenant()->id() ? 'gym' : 'platform',
            'gym_id' => tenant()->id(),
            'generated_at' => now()->toIso8601String(),
            'widgets' => $widgets,
        ];
    }
}
