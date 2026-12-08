<?php

namespace App\Services\Gamification;

use App\Models\Badge;
use App\Models\Player;
use App\Models\PlayerBadge;
use App\Services\Notifications\NotificationService;
use Illuminate\Database\QueryException;
use Illuminate\Support\Collection;

/**
 * Evaluates badge criteria (data-driven: {metric, operator, value, period}) for a player and awards
 * each badge at most once (unique player_id+badge_id). No badge-specific logic lives in code.
 */
class BadgeEvaluator
{
    public const OPERATORS = ['gte', 'gt', 'eq'];

    public const PERIODS = ['all_time', '30d', '7d'];

    public function __construct(private MetricResolver $metrics, private PointsService $points, private NotificationService $notifications)
    {
    }

    /** Must run inside the player's tenant context. @return Collection<int, Badge> newly awarded */
    public function evaluate(Player $player): Collection
    {
        $owned = PlayerBadge::where('player_id', $player->id)->pluck('badge_id')->all();
        $badges = Badge::where('is_active', true)->whereNotIn('id', $owned)->orderBy('sort_order')->get();
        $awarded = collect();
        $cache = [];

        foreach ($badges as $badge) {
            $progress = $this->progress($player, $badge, $cache);
            if ($progress === null || ! $progress['met']) {
                continue;
            }
            try {
                PlayerBadge::create(['gym_id' => $player->gym_id, 'player_id' => $player->id, 'badge_id' => $badge->id, 'awarded_at' => now()]);
            } catch (QueryException $e) {
                if (($e->errorInfo[1] ?? null) === 1062) {
                    continue;
                }
                throw $e;
            }
            $awarded->push($badge);
            if ($badge->points_reward > 0) {
                $this->points->grant($player, $badge->points_reward, $badge->points_reward, 'badge.earned', 'badge', $badge->id, 'Badge: '.$badge->slug);
            }
            $player->loadMissing('user');
            if ($player->user) {
                $this->notifications->notify($player->user, 'badge.earned', [
                    'player_name' => $player->user->first_name,
                    'badge_name' => $badge->name,
                    'badge_description' => $badge->description,
                ], ['badge_id' => $badge->id]);
            }
        }

        return $awarded;
    }

    /** @return array{current: float, target: float, percent: int, met: bool}|null  null = invalid criteria */
    public function progress(Player $player, Badge $badge, array &$cache = []): ?array
    {
        $c = $badge->criteria ?? [];
        $metric = $c['metric'] ?? null;
        $target = (float) ($c['value'] ?? 0);
        $operator = $c['operator'] ?? 'gte';
        $period = $c['period'] ?? 'all_time';
        if (! in_array($metric, MetricResolver::METRICS, true) || ! in_array($operator, self::OPERATORS, true)) {
            return null;
        }
        $key = $metric.'|'.$period;
        $current = $cache[$key] ??= $this->metrics->resolve($player->id, $metric, MetricResolver::periodStart($period));
        $met = match ($operator) {
            'gt' => $current > $target,
            'eq' => abs($current - $target) < 0.0001,
            default => $current >= $target,
        };

        return [
            'current' => $current,
            'target' => $target,
            'percent' => $target > 0 ? (int) min(100, floor($current / $target * 100)) : ($met ? 100 : 0),
            'met' => $met,
        ];
    }

    public static function criteriaRules(string $prefix = 'criteria'): array
    {
        return [
            $prefix => ['required', 'array'],
            "{$prefix}.metric" => ['required', 'in:'.implode(',', MetricResolver::METRICS)],
            "{$prefix}.operator" => ['nullable', 'in:'.implode(',', self::OPERATORS)],
            "{$prefix}.value" => ['required', 'numeric', 'min:0'],
            "{$prefix}.period" => ['nullable', 'in:'.implode(',', self::PERIODS)],
        ];
    }
}
