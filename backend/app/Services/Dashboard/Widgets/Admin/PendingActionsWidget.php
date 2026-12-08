<?php

namespace App\Services\Dashboard\Widgets\Admin;

use App\Models\Coach;
use App\Models\Player;
use App\Services\Dashboard\DashboardWidget;

/** Work items for admins: unassigned players, coaches at capacity. */
class PendingActionsWidget implements DashboardWidget
{
    public function key(): string
    {
        return 'pending_actions';
    }

    public function data(): array
    {
        $unassigned = fn () => Player::query()->whereNull('coach_id')->whereIn('status', ['active', 'lead']);

        $coaches = Coach::query()
            ->with('user:id,name,first_name,last_name,avatar_path')
            ->whereNotNull('max_clients')
            ->where('status', 'active')
            ->withCount('players')
            ->get()
            ->filter(fn (Coach $c) => $c->players_count >= $c->max_clients)
            ->values();

        return [
            'players_without_coach' => [
                'count' => $unassigned()->count(),
                'items' => $unassigned()->with('user:id,name,first_name,last_name,avatar_path')->latest()->limit(5)->get()
                    ->map(fn (Player $p) => [
                        'id' => $p->id,
                        'name' => $p->user?->name,
                        'avatar_url' => $p->user?->avatar_url,
                        'created_at' => $p->created_at?->toIso8601String(),
                    ])->all(),
            ],
            'coaches_at_capacity' => [
                'count' => $coaches->count(),
                'items' => $coaches->take(10)->map(fn (Coach $c) => [
                    'id' => $c->id,
                    'name' => $c->user?->name,
                    'assigned_players' => $c->players_count,
                    'max_clients' => $c->max_clients,
                ])->values()->all(),
            ],
        ];
    }
}
