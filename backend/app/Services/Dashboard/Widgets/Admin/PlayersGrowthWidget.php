<?php

namespace App\Services\Dashboard\Widgets\Admin;

use App\Models\Player;
use App\Services\Dashboard\DashboardWidget;
use Illuminate\Support\Carbon;

/** New and cumulative players per ISO week for the last 12 weeks. */
class PlayersGrowthWidget implements DashboardWidget
{
    public const WEEKS = 12;

    public function key(): string
    {
        return 'players_growth';
    }

    public function data(): array
    {
        $start = now()->startOfWeek()->subWeeks(self::WEEKS - 1);

        $daily = Player::query()
            ->where('created_at', '>=', $start)
            ->selectRaw('DATE(created_at) as day, COUNT(*) as aggregate')
            ->groupBy('day')
            ->pluck('aggregate', 'day');

        $running = Player::query()->where('created_at', '<', $start)->count();
        $series = [];
        for ($i = 0; $i < self::WEEKS; $i++) {
            $weekStart = $start->copy()->addWeeks($i);
            $weekEnd = $weekStart->copy()->endOfWeek();
            $new = (int) $daily->filter(fn ($count, $day) => Carbon::parse($day)->between($weekStart, $weekEnd))->sum();
            $running += $new;
            $series[] = ['week_start' => $weekStart->toDateString(), 'new_players' => $new, 'total_players' => $running];
        }

        return ['interval' => 'week', 'series' => $series];
    }
}
