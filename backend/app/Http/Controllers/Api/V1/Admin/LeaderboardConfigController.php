<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Gamification\LeaderboardRequest;
use App\Http\Resources\Gamification\LeaderboardResource;
use App\Models\Leaderboard;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Which leaderboards the gym shows to members. */
class LeaderboardConfigController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(Leaderboard::query(), $request)
            ->filters(['is_active' => 'bool', 'metric' => 'exact'])
            ->sorts(['sort_order', 'created_at'], default: 'sort_order');

        return $this->paginated($q->paginate(), LeaderboardResource::class);
    }

    public function store(LeaderboardRequest $request): JsonResponse
    {
        return $this->created(LeaderboardResource::make(Leaderboard::create($request->validated())));
    }

    public function show(int $id): JsonResponse
    {
        return $this->success(LeaderboardResource::make(Leaderboard::findOrFail($id)));
    }

    public function update(LeaderboardRequest $request, int $id): JsonResponse
    {
        $board = Leaderboard::findOrFail($id);
        $board->update($request->validated());

        return $this->success(LeaderboardResource::make($board->fresh()), __('api.updated'));
    }

    public function destroy(int $id): JsonResponse
    {
        Leaderboard::findOrFail($id)->delete();

        return $this->noContent();
    }
}
