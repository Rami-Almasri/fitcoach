<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Gamification\LeaderboardResource;
use App\Models\Leaderboard;
use App\Models\Player;
use App\Services\Gamification\LeaderboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeaderboardController extends ApiController
{
    /** GET /leaderboards?metric=points|xp|workouts|prs|streak|challenge:{id}&period=week|month|all_time&limit=20 */
    public function index(Request $request, LeaderboardService $service): JsonResponse
    {
        $data = $request->validate([
            'metric' => ['required', 'string', 'regex:/^(points|xp|workouts|prs|streak|challenge:\d+)$/'],
            'period' => ['nullable', 'in:week,month,all_time'],
            'limit' => ['nullable', 'integer', 'between:1,100'],
        ]);
        $viewer = Player::where('user_id', $request->user()->id)->first();

        return $this->success($service->board($data['metric'], $data['period'] ?? 'all_time', (int) ($data['limit'] ?? 20), $viewer));
    }

    /** GET /leaderboards/boards: boards configured (active) by the gym. */
    public function boards(): JsonResponse
    {
        $boards = Leaderboard::where('is_active', true)->orderBy('sort_order')->limit(50)->get();

        return $this->success(LeaderboardResource::collection($boards)->resolve(request()));
    }
}
