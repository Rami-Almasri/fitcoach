<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Progress\PlayerGoalRequest;
use App\Http\Resources\Progress\PlayerGoalResource;
use App\Models\PlayerGoal;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Player self-service goals (core table player_goals). */
class GoalController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $q = ListQuery::for(PlayerGoal::query()->where('player_id', $player->id)->with('trainingGoal'), $request)
            ->search(['title'])
            ->filters(['status' => 'exact', 'is_primary' => 'bool'])
            ->sorts(['created_at', 'target_date', 'title'], default: '-created_at');

        return $this->paginated($q->paginate(), PlayerGoalResource::class);
    }

    public function show(Request $request, PlayerGoal $goal): JsonResponse
    {
        $this->own($request, $goal);

        return $this->success(new PlayerGoalResource($goal->load('trainingGoal')));
    }

    public function store(PlayerGoalRequest $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $goal = DB::transaction(function () use ($request, $player) {
            $data = $request->validated();
            if (! empty($data['is_primary'])) {
                PlayerGoal::where('player_id', $player->id)->update(['is_primary' => false]);
            }

            return PlayerGoal::create($data + ['player_id' => $player->id, 'status' => 'active']);
        });

        return $this->created(new PlayerGoalResource($goal->load('trainingGoal')));
    }

    public function update(PlayerGoalRequest $request, PlayerGoal $goal): JsonResponse
    {
        $this->own($request, $goal);
        DB::transaction(function () use ($request, $goal) {
            $data = $request->validated();
            if (! empty($data['is_primary'])) {
                PlayerGoal::where('player_id', $goal->player_id)->whereKeyNot($goal->id)->update(['is_primary' => false]);
            }
            if (isset($data['status'])) {
                $data['achieved_at'] = $data['status'] === 'achieved' ? ($goal->achieved_at ?? now()) : null;
            }
            $goal->fill($data)->save();
        });

        return $this->success(new PlayerGoalResource($goal->load('trainingGoal')), __('api.updated'));
    }

    public function achieve(Request $request, PlayerGoal $goal): JsonResponse
    {
        $this->own($request, $goal);
        $goal->forceFill(['status' => 'achieved', 'achieved_at' => $goal->achieved_at ?? now()])->save();

        return $this->success(new PlayerGoalResource($goal->load('trainingGoal')), __('api.updated'));
    }

    public function destroy(Request $request, PlayerGoal $goal): JsonResponse
    {
        $this->own($request, $goal);
        $goal->delete();

        return $this->noContent();
    }

    private function own(Request $request, PlayerGoal $goal): void
    {
        abort_unless($goal->player_id === PlayerAccess::self($request->user())->id, 404);
    }
}
