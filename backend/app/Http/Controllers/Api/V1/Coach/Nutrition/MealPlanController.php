<?php

namespace App\Http\Controllers\Api\V1\Coach\Nutrition;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Nutrition\MealPlanRequest;
use App\Http\Resources\Nutrition\MealPlanAssignmentResource;
use App\Http\Resources\Nutrition\MealPlanResource;
use App\Models\MealPlan;
use App\Models\MealPlanAssignment;
use App\Models\Player;
use App\Services\Nutrition\MealPlanService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coach meal plans (permission nutrition.manage, feature nutrition). Plans are gym-wide; edits by creator or players.view_all. */
class MealPlanController extends ApiController
{
    public function __construct(private MealPlanService $service)
    {
    }

    /** GET /coach/meal-plans?search=&filter[is_template]=1&filter[status]=active&filter[mine]=1 */
    public function index(Request $request): JsonResponse
    {
        $uid = $request->user()->id;
        $list = ListQuery::for(MealPlan::query()->with('creator:id,name')->withCount(['meals', 'assignments']), $request)
            ->search(['name', 'goal'])
            ->filters([
                'is_template' => 'bool',
                'status' => 'exact',
                'goal' => 'exact',
                'mine' => fn ($q, $v) => filter_var($v, FILTER_VALIDATE_BOOLEAN) ? $q->where('created_by', $uid) : null,
            ])
            ->sorts(['created_at', 'name', 'total_calories', 'updated_at'])
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), MealPlanResource::class);
    }

    public function show(int $mealPlanId): JsonResponse
    {
        $mealPlan = MealPlan::query()->findOrFail($mealPlanId);
        return $this->success(new MealPlanResource($mealPlan->load(MealPlanService::RELATIONS)));
    }

    public function store(MealPlanRequest $request): JsonResponse
    {
        $plan = $this->service->save(null, $request->validated(), $request->user());

        return $this->created(new MealPlanResource($plan));
    }

    public function update(MealPlanRequest $request, int $mealPlanId): JsonResponse
    {
        $mealPlan = MealPlan::query()->findOrFail($mealPlanId);
        abort_unless($mealPlan->isEditableBy($request->user()), 403);
        $plan = $this->service->save($mealPlan, $request->validated(), $request->user());

        return $this->success(new MealPlanResource($plan), __('api.updated'));
    }

    public function destroy(Request $request, int $mealPlanId): JsonResponse
    {
        $mealPlan = MealPlan::query()->findOrFail($mealPlanId);
        abort_unless($mealPlan->isEditableBy($request->user()), 403);
        MealPlanAssignment::query()->where('meal_plan_id', $mealPlan->id)->where('active', true)->update(['active' => false]);
        $mealPlan->delete();

        return $this->noContent();
    }

    public function duplicate(Request $request, int $mealPlanId): JsonResponse
    {
        $mealPlan = MealPlan::query()->findOrFail($mealPlanId);
        $data = $request->validate(['name' => ['nullable', 'string', 'max:150']]);
        $copy = $this->service->duplicate($mealPlan, $request->user(), $data['name'] ?? null);

        return $this->created(new MealPlanResource($copy));
    }

    /** POST /coach/meal-plans/{p}/assign {player_ids[], start_date?, end_date?} — players must be accessible to the coach. */
    public function assign(Request $request, int $mealPlanId): JsonResponse
    {
        $mealPlan = MealPlan::query()->findOrFail($mealPlanId);
        $data = $request->validate([
            'player_ids' => ['required', 'array', 'min:1', 'max:200'],
            'player_ids.*' => ['integer', 'distinct'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);
        $user = $request->user()->loadMissing('coach');
        $players = Player::query()->accessibleBy($user)->whereIn('id', $data['player_ids'])->get();
        if ($players->count() !== count($data['player_ids'])) {
            return $this->error(__('api.validation_failed'), 422, ['player_ids' => [__('validation.exists', ['attribute' => 'player ids'])]]);
        }
        $assignments = $this->service->assign($mealPlan, $players, $data['start_date'] ?? now()->toDateString(), $data['end_date'] ?? null, $user);
        audit('meal_plan.assigned', $mealPlan, ['player_ids' => $players->pluck('id')->all()]);

        return $this->created(MealPlanAssignmentResource::collection($assignments->each->load('player.user:id,name'))->resolve($request));
    }

    /** GET /coach/meal-plans/{p}/assignments */
    public function assignments(Request $request, int $mealPlanId): JsonResponse
    {
        $mealPlan = MealPlan::query()->findOrFail($mealPlanId);
        $user = $request->user()->loadMissing('coach');
        $query = MealPlanAssignment::query()->where('meal_plan_id', $mealPlan->id)
            ->whereIn('player_id', Player::query()->accessibleBy($user)->select('id'))
            ->with('player.user:id,name');
        $list = ListQuery::for($query, $request)->filters(['active' => 'bool'])->sorts(['created_at', 'start_date']);

        return $this->paginated($list->paginate(), MealPlanAssignmentResource::class);
    }

    /** DELETE /coach/meal-plan-assignments/{id} — ends an assignment. */
    public function unassign(Request $request, int $id): JsonResponse
    {
        $assignment = MealPlanAssignment::query()->with('player')->findOrFail($id);
        $user = $request->user()->loadMissing('coach');
        abort_unless($assignment->player && $assignment->player->isAccessibleBy($user), 404);
        $assignment->update(['active' => false, 'end_date' => $assignment->end_date ?? now()->toDateString()]);

        return $this->noContent();
    }
}
