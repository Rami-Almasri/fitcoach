<?php

namespace App\Http\Controllers\Api\V1\Coach\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Coach\Training\Concerns\ResolvesTrainingModels;
use App\Http\Resources\Training\ProgressionSuggestionResource;
use App\Models\Player;
use App\Models\ProgressionSuggestion;
use App\Models\User;
use App\Services\Training\ProgressionService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coach review queue for progression suggestions (never auto-applied). */
class ProgressionSuggestionController extends ApiController
{
    use ResolvesTrainingModels;

    public function __construct(private ProgressionService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $playerIds = Player::accessibleBy($request->user())->where('user_id', '!=', $request->user()->id)->select('id');
        $query = ProgressionSuggestion::whereIn('player_id', $playerIds)
            ->with(['player.user:id,name', 'exercise:id,name', 'scheduledWorkout:id,scheduled_date']);
        $list = ListQuery::for($query, $request)
            ->filters(['status' => 'in', 'player_id' => 'exact', 'exercise_id' => 'exact', 'rule' => 'exact'])
            ->sorts(['created_at'], default: '-created_at');
        if (! $request->has('filter.status')) {
            $list->tap(fn ($q) => $q->where('status', 'pending'));
        }

        return $this->paginated($list->paginate(), ProgressionSuggestionResource::class);
    }

    private function suggestion(User $user, int $id): ProgressionSuggestion
    {
        $s = ProgressionSuggestion::findOrFail($id);
        $this->coachPlayer($user, $s->player_id);

        return $s;
    }

    public function apply(Request $request, int $suggestion): JsonResponse
    {
        $data = $request->validate(['weight_kg' => ['nullable', 'numeric', 'between:0,1000']]);
        $s = $this->service->apply($this->suggestion($request->user(), $suggestion), $request->user(),
            isset($data['weight_kg']) ? (float) $data['weight_kg'] : null);

        return $this->success(new ProgressionSuggestionResource($s->load(['exercise:id,name'])), __('training.suggestion_applied'));
    }

    public function dismiss(Request $request, int $suggestion): JsonResponse
    {
        $s = $this->service->dismiss($this->suggestion($request->user(), $suggestion), $request->user());

        return $this->success(new ProgressionSuggestionResource($s->load(['exercise:id,name'])), __('training.suggestion_dismissed'));
    }
}
