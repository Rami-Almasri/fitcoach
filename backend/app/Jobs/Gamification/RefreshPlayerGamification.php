<?php

namespace App\Jobs\Gamification;

use App\Models\Player;
use App\Services\Gamification\BadgeEvaluator;
use App\Services\Gamification\ChallengeService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;

/** Queued after point-earning activity: evaluates badges and refreshes the player's challenge progress. */
class RefreshPlayerGamification implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 3;

    public function __construct(public int $playerId)
    {
    }

    public function handle(BadgeEvaluator $badges, ChallengeService $challenges): void
    {
        $player = Player::withoutGymScope()->find($this->playerId);
        if (! $player) {
            return;
        }
        tenant()->runAs((int) $player->gym_id, function () use ($player, $badges, $challenges) {
            if (! features()->enabled('gamification', (int) $player->gym_id)) {
                return;
            }
            $challenges->refreshForPlayer($player);
            $badges->evaluate($player);
        });
    }
}
