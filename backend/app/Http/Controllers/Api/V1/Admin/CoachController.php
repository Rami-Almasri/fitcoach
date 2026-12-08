<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Coach\CoachRequest;
use App\Http\Requests\Admin\Gym\GymMediaRequest;
use App\Http\Resources\Admin\CoachDetailResource;
use App\Http\Resources\Admin\CoachResource;
use App\Http\Resources\Admin\PlayerResource;
use App\Models\Coach;
use App\Models\Player;
use App\Services\Admin\CoachService;
use App\Services\Admin\UserAccountService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coaches of the current gym (tenant scoped; permissions coaches.*). */
class CoachController extends AdminController
{
    public function __construct(private CoachService $coaches)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Coach::query()
            ->with('user')
            ->withCount(['players', 'players as active_players_count' => fn ($q) => $q->where('status', 'active')]);

        $list = ListQuery::for($query, $request)
            ->search(['slug', 'user.first_name', 'user.last_name', 'user.email', 'user.phone'])
            ->filters([
                'status' => 'exact',
                'is_public' => 'bool',
                'accepts_new_clients' => 'bool',
                'created_at' => 'date_range',
                'hire_date' => 'date_range',
            ])
            ->sorts([
                'created_at', 'hire_date', 'status', 'years_experience', 'players_count',
                'name' => fn ($q, $dir) => $q->orderBy(
                    \App\Models\User::select('name')->whereColumn('users.id', 'coaches.user_id')->limit(1), $dir
                ),
            ], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), CoachResource::class);
    }

    public function store(CoachRequest $request): JsonResponse
    {
        $coach = $this->coaches->create($this->requireGym(), $request->validated() + ['avatar' => $request->file('avatar')], $request->user());

        return $this->created(new CoachDetailResource($this->fresh($coach->id)));
    }

    public function show(Coach $coach): JsonResponse
    {
        return $this->success(new CoachDetailResource($this->fresh($coach->id, true)));
    }

    public function update(CoachRequest $request, Coach $coach): JsonResponse
    {
        $coach->loadMissing('user', 'gym');
        $this->coaches->update($coach, $request->validated() + ['avatar' => $request->file('avatar')], $request->user());

        return $this->success(new CoachDetailResource($this->fresh($coach->id)), __('api.updated'));
    }

    public function avatar(GymMediaRequest $request, Coach $coach, UserAccountService $accounts): JsonResponse
    {
        $coach->loadMissing('user');
        $accounts->storeAvatar($coach->user, $request->file('file'));

        return $this->success(new CoachDetailResource($this->fresh($coach->id)), __('api.saved'));
    }

    public function suspend(Coach $coach): JsonResponse
    {
        $this->coaches->setStatus($coach->loadMissing('user'), 'suspended');

        return $this->success(new CoachDetailResource($this->fresh($coach->id)), __('admin.coach_suspended'));
    }

    public function activate(Coach $coach): JsonResponse
    {
        $this->coaches->setStatus($coach->loadMissing('user'), 'active');

        return $this->success(new CoachDetailResource($this->fresh($coach->id)), __('admin.coach_activated'));
    }

    public function invite(Coach $coach, UserAccountService $accounts): JsonResponse
    {
        $accounts->sendInvitation($coach->loadMissing('user')->user);

        return $this->success(null, __('admin.invitation_sent'));
    }

    public function destroy(Coach $coach): JsonResponse
    {
        $this->coaches->delete($coach->loadMissing('user'));

        return $this->noContent();
    }

    public function restore(int $coach): JsonResponse
    {
        $model = Coach::onlyTrashed()->with('user')->findOrFail($coach);
        $this->coaches->restore($model);

        return $this->success(new CoachDetailResource($this->fresh($model->id)), __('admin.restored'));
    }

    /** Players assigned to the coach (paginated). */
    public function players(Request $request, Coach $coach): JsonResponse
    {
        $query = Player::query()->where('coach_id', $coach->id)
            ->with(['user', 'experienceLevel', 'primaryGoal']);

        $list = ListQuery::for($query, $request)
            ->search(['user.first_name', 'user.last_name', 'user.email'])
            ->filters(['status' => 'exact'])
            ->sorts(['created_at', 'status', 'last_activity_at'], default: '-created_at');

        return $this->paginated($list->paginate(), PlayerResource::class);
    }

    private function fresh(int $id, bool $withTrashed = false): Coach
    {
        return Coach::query()
            ->when($withTrashed, fn ($q) => $q->withTrashed())
            ->with('user')
            ->withCount(['players', 'players as active_players_count' => fn ($q) => $q->where('status', 'active')])
            ->findOrFail($id);
    }
}
