<?php

namespace App\Services\Gamification;

use App\Jobs\Gamification\RefreshPlayerGamification;
use App\Models\Player;
use App\Models\PointRule;
use App\Models\PointsTransaction;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

/**
 * Points/XP ledger. Idempotent per (player, source_type, source_id, event_key) via a DB unique key,
 * so replaying the same domain event never double-awards. Rules: gym row overrides platform row.
 */
class PointsService
{
    /** Award according to the event's point rule. Returns null when nothing was awarded. */
    public function award(Player $player, string $eventKey, string $sourceType, int $sourceId, ?string $reason = null): ?PointsTransaction
    {
        $gymId = (int) $player->gym_id;
        if (! features()->enabled('gamification', $gymId)) {
            return null;
        }
        $rule = $this->ruleFor($eventKey, $gymId);
        if (! $rule || ! $rule->is_active || ($rule->points === 0 && $rule->xp === 0)) {
            return null;
        }
        if ($rule->daily_cap !== null) {
            $today = PointsTransaction::withoutGymScope()->where('player_id', $player->id)->where('event_key', $eventKey)
                ->where('created_at', '>=', now()->startOfDay())->count();
            if ($today >= $rule->daily_cap) {
                return null;
            }
        }

        return $this->grant($player, $rule->points, $rule->xp, $eventKey, $sourceType, $sourceId, $reason, $rule->id);
    }

    /** Direct grant (challenge rewards, badge rewards, manual adjustments). Idempotent per source. */
    public function grant(Player $player, int $points, int $xp, string $eventKey, string $sourceType, int $sourceId, ?string $reason = null, ?int $ruleId = null, ?int $createdBy = null, bool $refresh = true): ?PointsTransaction
    {
        try {
            $tx = PointsTransaction::withoutGymScope()->create([
                'gym_id' => $player->gym_id,
                'player_id' => $player->id,
                'points' => $points,
                'xp' => $xp,
                'event_key' => $eventKey,
                'source_type' => $sourceType,
                'source_id' => $sourceId,
                'rule_id' => $ruleId,
                'reason' => $reason ? mb_substr($reason, 0, 255) : null,
                'created_by' => $createdBy,
            ]);
        } catch (QueryException $e) {
            if (($e->errorInfo[1] ?? null) === 1062) {
                return null; // already awarded for this source
            }
            throw $e;
        }

        if ($refresh) {
            $playerId = $player->id;
            DB::afterCommit(fn () => RefreshPlayerGamification::dispatch($playerId));
        }

        return $tx;
    }

    public function ruleFor(string $eventKey, int $gymId): ?PointRule
    {
        return PointRule::withoutGymScope()
            ->where('event_key', $eventKey)
            ->where(fn ($q) => $q->whereNull('gym_id')->orWhere('gym_id', $gymId))
            ->orderByRaw('gym_id IS NULL') // gym row first
            ->first();
    }

    /** @return array{points:int, xp:int} */
    public function totals(int $playerId): array
    {
        $row = PointsTransaction::withoutGymScope()->where('player_id', $playerId)
            ->selectRaw('COALESCE(SUM(points),0) as p, COALESCE(SUM(xp),0) as x')->first();

        return ['points' => (int) $row->p, 'xp' => (int) $row->x];
    }
}
