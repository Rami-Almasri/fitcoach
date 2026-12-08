<?php

namespace App\Services\Admin;

use App\Models\Coach;
use App\Models\Player;
use Closure;
use Illuminate\Support\Facades\Log;

/**
 * Builds the `stats` block of the admin coach detail endpoint. Other modules extend it
 * from their service provider:
 *
 *   app(CoachStatsService::class)->extend('workouts_assigned', fn (Coach $coach) => ...);
 *
 * Each extension is isolated: a failing extension yields null instead of breaking the page.
 */
class CoachStatsService
{
    /** @var array<string, Closure(Coach): mixed> */
    private array $extensions = [];

    public function extend(string $key, Closure $resolver): void
    {
        $this->extensions[$key] = $resolver;
    }

    /** @return array<string, mixed> */
    public function for(Coach $coach): array
    {
        $counts = Player::withoutGymScope()
            ->where('gym_id', $coach->gym_id)
            ->where('coach_id', $coach->id)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active")
            ->selectRaw('SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as new_30d', [now()->subDays(30)])
            ->first();

        $total = (int) ($counts->total ?? 0);
        $stats = [
            'assigned_players' => $total,
            'active_players' => (int) ($counts->active ?? 0),
            'new_players_30d' => (int) ($counts->new_30d ?? 0),
            'max_clients' => $coach->max_clients,
            'capacity_percent' => $coach->max_clients ? (int) round(min(100, $total / $coach->max_clients * 100)) : null,
            'at_capacity' => $coach->max_clients !== null && $total >= $coach->max_clients,
        ];

        foreach ($this->extensions as $key => $resolver) {
            try {
                $stats[$key] = $resolver($coach);
            } catch (\Throwable $e) {
                Log::warning('Coach stats extension failed', ['key' => $key, 'error' => $e->getMessage()]);
                $stats[$key] = null;
            }
        }

        return $stats;
    }
}
