<?php

namespace App\Http\Controllers\Api\V1\Player\Nutrition;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Coach\Nutrition\PlayerNutritionController;
use App\Http\Requests\Nutrition\NutritionLogRequest;
use App\Http\Resources\Nutrition\MealPlanAssignmentResource;
use App\Http\Resources\Nutrition\NutritionLogResource;
use App\Models\MealPlanAssignment;
use App\Models\NutritionLog;
use App\Models\Player;
use App\Models\WaterLog;
use App\Services\Nutrition\MealPlanService;
use App\Services\Nutrition\NutritionService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Player portal nutrition: daily dashboard, food log, water, assigned plan, summary. Own data only. */
class NutritionController extends ApiController
{
    public function __construct(private NutritionService $nutrition)
    {
    }

    /** GET /player/nutrition/today?date=YYYY-MM-DD */
    public function today(Request $request): JsonResponse
    {
        $request->validate(['date' => ['nullable', 'date']]);
        $player = $this->player($request);
        $day = $this->nutrition->day($player, $request->query('date') ?: NutritionService::today($request->user()));
        $day['meals'] = collect($day['meals'])->map(fn ($m) => ['items' => NutritionLogResource::collection($m['items'])->resolve($request)] + $m)->all();

        return $this->success($day);
    }

    /** GET /player/nutrition/logs?date= | ?filter[log_date][from]=&filter[log_date][to]= */
    public function logs(Request $request): JsonResponse
    {
        $request->validate(['date' => ['nullable', 'date']]);
        $player = $this->player($request);
        $query = NutritionLog::query()->where('player_id', $player->id)->with(['food', 'servingUnit'])
            ->when($request->query('date'), fn ($q, $d) => $q->whereDate('log_date', $d));
        $list = ListQuery::for($query, $request)
            ->filters(['log_date' => 'date_range', 'meal_slot' => 'exact'])
            ->sorts(['log_date', 'created_at'], '-log_date');

        return $this->paginated($list->paginate(), NutritionLogResource::class);
    }

    public function storeLog(NutritionLogRequest $request): JsonResponse
    {
        $player = $this->player($request);
        $log = NutritionLog::create($this->nutrition->logAttributes($request->validated()) + ['player_id' => $player->id]);

        return $this->created(new NutritionLogResource($log->load(['food', 'servingUnit'])));
    }

    public function updateLog(NutritionLogRequest $request, int $log): JsonResponse
    {
        $model = $this->ownLog($request, $log);
        $model->update($this->nutrition->logAttributes($request->validated(), $model));

        return $this->success(new NutritionLogResource($model->load(['food', 'servingUnit'])), __('api.updated'));
    }

    public function destroyLog(Request $request, int $log): JsonResponse
    {
        $this->ownLog($request, $log)->delete();

        return $this->noContent();
    }

    /** POST /player/nutrition/water {amount_ml, log_date?, logged_at?} */
    public function storeWater(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount_ml' => ['required', 'integer', 'min:1', 'max:5000'],
            'log_date' => ['nullable', 'date', 'before_or_equal:'.now()->addDay()->toDateString()],
            'logged_at' => ['nullable', 'date'],
        ]);
        $player = $this->player($request);
        $water = WaterLog::create([
            'player_id' => $player->id,
            'amount_ml' => $data['amount_ml'],
            'log_date' => $data['log_date'] ?? NutritionService::today($request->user()),
            'logged_at' => $data['logged_at'] ?? now(),
        ]);

        return $this->created([
            'id' => $water->id,
            'amount_ml' => $water->amount_ml,
            'log_date' => $water->log_date->toDateString(),
            'logged_at' => $water->logged_at?->toIso8601String(),
        ]);
    }

    public function destroyWater(Request $request, int $id): JsonResponse
    {
        $player = $this->player($request);
        WaterLog::query()->where('player_id', $player->id)->findOrFail($id)->delete();

        return $this->noContent();
    }

    /** GET /player/meal-plans — active assignment(s) with full nested plan and macros. */
    public function mealPlans(Request $request): JsonResponse
    {
        $player = $this->player($request);
        $assignments = MealPlanAssignment::query()->where('player_id', $player->id)->where('active', true)
            ->with(array_merge(['plan'], array_map(fn ($r) => 'plan.'.$r, MealPlanService::RELATIONS)))
            ->latest('id')->limit(10)->get();

        return $this->success(MealPlanAssignmentResource::collection($assignments)->resolve($request));
    }

    /** GET /player/nutrition/summary?from&to — daily series + adherence. */
    public function summary(Request $request): JsonResponse
    {
        $player = $this->player($request);
        $today = NutritionService::today($request->user());
        [$from, $to] = PlayerNutritionController::range($request, $today);

        return $this->success($this->nutrition->summary($player, $from, $to, $today));
    }

    private function player(Request $request): Player
    {
        $player = Player::query()->where('user_id', $request->user()->id)->first();
        abort_unless($player, 403);

        return $player;
    }

    private function ownLog(Request $request, int $id): NutritionLog
    {
        return NutritionLog::query()->where('player_id', $this->player($request)->id)->findOrFail($id);
    }
}
