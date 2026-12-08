<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Player\PlayerGoalRequest;
use App\Http\Resources\Admin\PlayerGoalResource;
use App\Models\Player;
use App\Models\PlayerGoal;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Player goals sub-resource (admin & coach portals). */
class PlayerGoalController extends AdminController
{
    public function index(Request $request, Player $player): JsonResponse
    {
        $this->authorize('view', $player);
        $list = ListQuery::for($player->goals()->with('trainingGoal')->getQuery(), $request)
            ->filters(['status' => 'in', 'is_primary' => 'bool'])
            ->sorts(['created_at', 'target_date', 'status'], default: '-created_at');

        return $this->paginated($list->paginate(), PlayerGoalResource::class);
    }

    public function store(PlayerGoalRequest $request, Player $player): JsonResponse
    {
        $this->authorize('update', $player);
        $goal = DB::transaction(function () use ($request, $player) {
            $data = $request->validated();
            if (! empty($data['is_primary'])) {
                $player->goals()->update(['is_primary' => false]);
            }
            $goal = $player->goals()->create($data + ['status' => 'active']);
            if (! empty($data['is_primary']) && ! empty($data['training_goal_id'])) {
                $player->update(['primary_goal_id' => $data['training_goal_id']]);
            }
            audit('player_goal.created', $goal, ['player_id' => $player->id], [], $goal->only(['title', 'status', 'target_date']));

            return $goal;
        });

        return $this->created(new PlayerGoalResource($goal->load('trainingGoal')));
    }

    public function show(Player $player, int $goal): JsonResponse
    {
        $this->authorize('view', $player);

        return $this->success(new PlayerGoalResource($player->goals()->with('trainingGoal')->findOrFail($goal)));
    }

    public function update(PlayerGoalRequest $request, Player $player, int $goal): JsonResponse
    {
        $this->authorize('update', $player);
        $model = $player->goals()->findOrFail($goal);

        DB::transaction(function () use ($request, $player, $model) {
            $data = $request->validated();
            if (! empty($data['is_primary'])) {
                $player->goals()->whereKeyNot($model->id)->update(['is_primary' => false]);
            }
            if (($data['status'] ?? null) === 'achieved' && ! $model->achieved_at) {
                $data['achieved_at'] = now();
            }
            $old = $model->only(array_keys($data));
            $model->update($data);
            audit('player_goal.updated', $model, ['player_id' => $player->id], $old, $model->only(array_keys($data)));
        });

        return $this->success(new PlayerGoalResource($model->load('trainingGoal')), __('api.updated'));
    }

    public function destroy(Player $player, int $goal): JsonResponse
    {
        $this->authorize('update', $player);
        $model = $player->goals()->findOrFail($goal);
        audit('player_goal.deleted', $model, ['player_id' => $player->id]);
        $model->delete();

        return $this->noContent();
    }
}
