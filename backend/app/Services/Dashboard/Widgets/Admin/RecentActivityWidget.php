<?php

namespace App\Services\Dashboard\Widgets\Admin;

use App\Http\Resources\Admin\AuditLogResource;
use App\Models\AuditLog;
use App\Models\User;
use App\Services\Dashboard\AuthorizesDashboardWidget;
use App\Services\Dashboard\DashboardWidget;

/** Last 15 audit entries of the gym (or platform-wide for super admins without a gym). */
class RecentActivityWidget implements AuthorizesDashboardWidget, DashboardWidget
{
    public function key(): string
    {
        return 'recent_activity';
    }

    public function canView(User $user): bool
    {
        return $user->can('audit.view');
    }

    public function data(): array
    {
        $logs = AuditLog::query()
            ->with('user:id,name,first_name,last_name,email,avatar_path')
            ->when(tenant()->id(), fn ($q, $gymId) => $q->where('gym_id', $gymId))
            ->latest('created_at')->latest('id')
            ->limit(15)
            ->get();

        return AuditLogResource::collection($logs)->resolve(request());
    }
}
