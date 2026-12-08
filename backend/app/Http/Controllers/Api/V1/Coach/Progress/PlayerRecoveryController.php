<?php

namespace App\Http\Controllers\Api\V1\Coach\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Shared\Progress\RecoveryEndpoints;
use App\Models\Player;
use App\Services\Progress\PlayerAccess;
use App\Services\Progress\StreakService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coach read-only view of a player's recovery, daily metrics and streaks (progress.view). */
class PlayerRecoveryController extends ApiController
{
    use RecoveryEndpoints;

    public function index(Request $request, Player $player): JsonResponse
    {
        return $this->recoveryList($request, PlayerAccess::ensure($request->user(), $player));
    }

    public function trend(Request $request, Player $player): JsonResponse
    {
        return $this->recoveryTrend($request, PlayerAccess::ensure($request->user(), $player));
    }

    public function metrics(Request $request, Player $player): JsonResponse
    {
        return $this->metricsList($request, PlayerAccess::ensure($request->user(), $player));
    }

    public function streaks(Request $request, Player $player, StreakService $streaks): JsonResponse
    {
        PlayerAccess::ensure($request->user(), $player);
        $player->loadMissing('user');

        return $this->success($streaks->forPlayer($player, $player->user));
    }
}
