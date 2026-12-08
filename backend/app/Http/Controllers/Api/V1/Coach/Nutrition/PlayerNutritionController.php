<?php

namespace App\Http\Controllers\Api\V1\Coach\Nutrition;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Nutrition\NutritionTargetRequest;
use App\Http\Resources\Nutrition\MealPlanAssignmentResource;
use App\Http\Resources\Nutrition\NutritionLogResource;
use App\Http\Resources\Nutrition\NutritionTargetResource;
use App\Models\MealPlanAssignment;
use App\Models\NutritionTarget;
use App\Models\Player;
use App\Services\Nutrition\MealPlanService;
use App\Services\Nutrition\NutritionService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coach view of one player's nutrition: targets (history), day view, summary, assigned plans. */
class PlayerNutritionController extends ApiController
{
    public function __construct(private NutritionService $nutrition)
    {
    }

    /** GET /coach/players/{player}/nutrition-targets — history, newest first. */
    public function targets(Request $request, int $playerId): JsonResponse
    {
        $player = Player::query()->findOrFail($playerId);
        $this->authorizePlayer($request, $player);
        $list = ListQuery::for(NutritionTarget::query()->where('player_id', $player->id)->with('setter:id,name'), $request)
            ->sorts(['effective_from', 'created_at'], '-effective_from');

        return $this->paginated($list->paginate(), NutritionTargetResource::class, [
            'current' => ($t = NutritionTarget::activeFor($player->id, NutritionService::today($request->user())))
                ? (new NutritionTargetResource($t))->resolve($request) : null,
        ]);
    }

    /** POST /coach/players/{player}/nutrition-targets — new target row (same effective date replaces). */
    public function storeTarget(NutritionTargetRequest $request, int $playerId): JsonResponse
    {
        $player = Player::query()->findOrFail($playerId);
        $this->authorizePlayer($request, $player);
        $data = $request->validated();
        $from = $data['effective_from'] ?? NutritionService::today($request->user());
        $target = NutritionTarget::updateOrCreate(
            ['player_id' => $player->id, 'effective_from' => $from],
            collect($data)->except('effective_from')->all() + ['set_by' => $request->user()->id]
        );

        return $this->created(new NutritionTargetResource($target->load('setter:id,name')));
    }

    /** GET /coach/players/{player}/nutrition/day?date= */
    public function day(Request $request, int $playerId): JsonResponse
    {
        $player = Player::query()->findOrFail($playerId);
        $this->authorizePlayer($request, $player);
        $request->validate(['date' => ['nullable', 'date']]);
        $day = $this->nutrition->day($player, $request->query('date') ?: NutritionService::today($request->user()));
        $day['meals'] = collect($day['meals'])->map(fn ($m) => ['items' => NutritionLogResource::collection($m['items'])->resolve($request)] + $m)->all();

        return $this->success($day);
    }

    /** GET /coach/players/{player}/nutrition/summary?from&to */
    public function summary(Request $request, int $playerId): JsonResponse
    {
        $player = Player::query()->findOrFail($playerId);
        $this->authorizePlayer($request, $player);
        [$from, $to] = self::range($request, NutritionService::today($request->user()));

        return $this->success($this->nutrition->summary($player, $from, $to, NutritionService::today($request->user())));
    }

    /** GET /coach/players/{player}/meal-plans — assignment history. */
    public function mealPlans(Request $request, int $playerId): JsonResponse
    {
        $player = Player::query()->findOrFail($playerId);
        $this->authorizePlayer($request, $player);
        $list = ListQuery::for(MealPlanAssignment::query()->where('player_id', $player->id)
            ->with(array_merge(['plan'], array_map(fn ($r) => 'plan.'.$r, MealPlanService::RELATIONS))), $request)
            ->filters(['active' => 'bool'])->sorts(['created_at', 'start_date']);

        return $this->paginated($list->paginate(), MealPlanAssignmentResource::class);
    }

    /** @return array{0:string,1:string} validated from/to (default last 7 days, max 92 days) */
    public static function range(Request $request, string $today): array
    {
        $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);
        $to = $request->query('to') ? date('Y-m-d', strtotime($request->query('to'))) : $today;
        $from = $request->query('from') ? date('Y-m-d', strtotime($request->query('from'))) : date('Y-m-d', strtotime($to.' -6 days'));
        if ((strtotime($to) - strtotime($from)) / 86400 > 92) {
            abort(422, 'The range may not exceed 92 days.');
        }

        return [$from, $to];
    }

    private function authorizePlayer(Request $request, Player $player): void
    {
        abort_unless($player->isAccessibleBy($request->user()->loadMissing('coach')), 404);
    }
}
