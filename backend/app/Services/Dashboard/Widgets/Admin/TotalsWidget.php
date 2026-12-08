<?php

namespace App\Services\Dashboard\Widgets\Admin;

use App\Models\Coach;
use App\Models\Gym;
use App\Models\Player;
use App\Services\Dashboard\DashboardWidget;

/** Headline counters (gym-scoped; platform view adds gym totals for super admins). */
class TotalsWidget implements DashboardWidget
{
    public function key(): string
    {
        return 'totals';
    }

    public function data(): array
    {
        $players = Player::query()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active")
            ->selectRaw("SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended")
            ->selectRaw('SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as new_30d', [now()->subDays(30)])
            ->first();
        $coaches = Coach::query()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active")
            ->selectRaw("SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) as suspended")
            ->first();

        $data = [
            'coaches' => (int) $coaches->total,
            'active_coaches' => (int) $coaches->active,
            'suspended_coaches' => (int) $coaches->suspended,
            'players' => (int) $players->total,
            'active_players' => (int) $players->active,
            'suspended_players' => (int) $players->suspended,
            'new_players_30d' => (int) $players->new_30d,
        ];

        if (auth()->user()?->is_super_admin && ! tenant()->id()) {
            $data['gyms'] = Gym::count();
            $data['active_gyms'] = Gym::whereIn('status', ['active', 'trial'])->count();
        }

        return $data;
    }
}
