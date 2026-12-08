<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Gym\GymMediaRequest;
use App\Http\Requests\Admin\Player\AssignCoachRequest;
use App\Http\Requests\Admin\Player\BulkPlayerRequest;
use App\Http\Requests\Admin\Player\PlayerRequest;
use App\Http\Resources\Admin\PlayerDetailResource;
use App\Http\Resources\Admin\PlayerResource;
use App\Models\Coach;
use App\Models\Player;
use App\Models\User;
use App\Services\Admin\PlayerExportService;
use App\Services\Admin\PlayerService;
use App\Services\Admin\UserAccountService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Players for the admin portal. The coach portal reuses this controller (Coach\PlayerController):
 * every query is restricted with Player::accessibleBy(), so coaches without `players.view_all`
 * only ever see their assigned players, and PlayerPolicy guards each record.
 */
class PlayerController extends AdminController
{
    public const EAGER = ['user', 'coach.user', 'experienceLevel', 'primaryGoal'];

    public function __construct(protected PlayerService $players)
    {
    }

    /** 'admin' | 'coach' — the coach portal auto-assigns new players to the acting coach. */
    protected function portal(): string
    {
        return 'admin';
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Player::class);

        return $this->paginated($this->listQuery($request)->paginate(), PlayerResource::class);
    }

    public function store(PlayerRequest $request): JsonResponse
    {
        $gym = $this->requireGym();
        $data = $request->validated() + ['avatar' => $request->file('avatar')];
        $user = $request->user()->loadMissing('coach');

        if ($this->portal() === 'coach' && empty($data['coach_id']) && $user->coach) {
            $data['coach_id'] = $user->coach->id;
        }

        $player = $this->players->create($gym, $data);

        return $this->created(new PlayerDetailResource($this->fresh($player->id)));
    }

    public function show(Player $player): JsonResponse
    {
        $this->authorize('view', $player);

        return $this->success(new PlayerDetailResource($this->fresh($player->id, true)));
    }

    public function update(PlayerRequest $request, Player $player): JsonResponse
    {
        $this->authorize('update', $player);
        $data = $request->validated() + ['avatar' => $request->file('avatar')];
        $player->loadMissing('user');

        if (array_key_exists('coach_id', $data)) {
            $this->authorize('assignCoach', $player);
            $coach = $data['coach_id'] ? Coach::findOrFail($data['coach_id']) : null;
            if ($coach?->id !== $player->coach_id) {
                $this->players->assignCoach($player, $coach, (bool) ($data['force'] ?? false));
            }
            unset($data['coach_id']);
        }
        $this->players->update($player, $data);

        return $this->success(new PlayerDetailResource($this->fresh($player->id)), __('api.updated'));
    }

    public function avatar(GymMediaRequest $request, Player $player, UserAccountService $accounts): JsonResponse
    {
        $this->authorize('update', $player);
        $accounts->storeAvatar($player->loadMissing('user')->user, $request->file('file'));

        return $this->success(new PlayerDetailResource($this->fresh($player->id)), __('api.saved'));
    }

    public function suspend(Player $player): JsonResponse
    {
        $this->authorize('update', $player);
        $this->players->setStatus($player->loadMissing('user'), 'suspended');

        return $this->success(new PlayerDetailResource($this->fresh($player->id)), __('admin.player_suspended'));
    }

    public function activate(Player $player): JsonResponse
    {
        $this->authorize('update', $player);
        $this->players->setStatus($player->loadMissing('user'), 'active');

        return $this->success(new PlayerDetailResource($this->fresh($player->id)), __('admin.player_activated'));
    }

    public function assignCoach(AssignCoachRequest $request, Player $player): JsonResponse
    {
        $this->authorize('assignCoach', $player);
        $coachId = $request->validated('coach_id');
        $coach = $coachId ? Coach::findOrFail($coachId) : null;
        $this->players->assignCoach($player, $coach, $request->boolean('force'));

        return $this->success(new PlayerDetailResource($this->fresh($player->id)), __('admin.coach_assigned'));
    }

    public function invite(Player $player, UserAccountService $accounts): JsonResponse
    {
        $this->authorize('update', $player);
        $accounts->sendInvitation($player->loadMissing('user')->user);

        return $this->success(null, __('admin.invitation_sent'));
    }

    public function destroy(Player $player): JsonResponse
    {
        $this->authorize('delete', $player);
        $this->players->delete($player->loadMissing('user'));

        return $this->noContent();
    }

    public function restore(Request $request, int $player): JsonResponse
    {
        $model = Player::onlyTrashed()->with('user')->findOrFail($player);
        $this->authorize('restore', $model);
        $this->players->restore($model);

        return $this->success(new PlayerDetailResource($this->fresh($model->id)), __('admin.restored'));
    }

    public function bulk(BulkPlayerRequest $request): JsonResponse
    {
        $data = $request->validated();
        $players = Player::query()->accessibleBy($request->user())->with('user')->whereKey($data['ids'])->get();
        $coach = ! empty($data['coach_id']) ? Coach::findOrFail($data['coach_id']) : null;

        $affected = $this->players->bulk($data['action'], $players, $coach);

        return $this->success(['action' => $data['action'], 'affected' => $affected], __('admin.bulk_done'));
    }

    public function export(Request $request, PlayerExportService $export): StreamedResponse
    {
        $this->authorize('viewAny', Player::class);
        audit('player.exported', null, ['filters' => (array) $request->query('filter', []), 'search' => $request->query('search')]);

        return $export->stream($this->listQuery($request)->query(), 'players-'.now()->format('Ymd-His').'.csv');
    }

    /** Shared by index & export: search / filters / sorts whitelisted, scoped to accessible players. */
    protected function listQuery(Request $request): ListQuery
    {
        /** @var User $user */
        $user = $request->user()->loadMissing('coach');
        $query = Player::query()->accessibleBy($user)->with(self::EAGER);

        return ListQuery::for($query, $request)
            ->search(['notes', 'user.first_name', 'user.last_name', 'user.email', 'user.phone', 'user.name'])
            ->filters([
                'status' => 'in',
                'coach_id' => function ($q, $value) {
                    $value === 'none' || $value === 'null'
                        ? $q->whereNull('players.coach_id')
                        : $q->whereIn('players.coach_id', is_array($value) ? $value : explode(',', (string) $value));
                },
                'experience_level_id' => 'in',
                'primary_goal_id' => 'in',
                'gender' => 'exact',
                'tags' => function ($q, $value) {
                    $tags = is_array($value) ? $value : explode(',', (string) $value);
                    $q->where(function ($q) use ($tags) {
                        foreach (array_filter($tags) as $tag) {
                            $q->orWhereJsonContains('players.tags', (string) $tag);
                        }
                    });
                },
                'created_at' => 'date_range',
                'start_date' => 'date_range',
                'last_activity_at' => 'date_range',
                'inactive_days' => function ($q, $value) {
                    $days = max(1, (int) $value);
                    $q->where(fn ($q) => $q->whereNull('players.last_activity_at')->orWhere('players.last_activity_at', '<', now()->subDays($days)));
                },
            ])
            ->sorts([
                'created_at', 'status', 'start_date', 'last_activity_at', 'date_of_birth',
                'name' => fn ($q, $dir) => $q->orderBy(User::select('name')->whereColumn('users.id', 'players.user_id')->limit(1), $dir),
                'email' => fn ($q, $dir) => $q->orderBy(User::select('email')->whereColumn('users.id', 'players.user_id')->limit(1), $dir),
            ], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));
    }

    protected function fresh(int $id, bool $withTrashed = false): Player
    {
        return Player::query()
            ->when($withTrashed, fn ($q) => $q->withTrashed())
            ->with([...self::EAGER, 'goals.trainingGoal'])
            ->findOrFail($id);
    }
}
