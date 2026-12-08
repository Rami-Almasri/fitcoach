<?php

namespace App\Http\Controllers\Api\V1\Player;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Gamification\BadgeResource;
use App\Http\Resources\Gamification\ChallengeResource;
use App\Models\Badge;
use App\Models\Challenge;
use App\Models\ChallengeParticipant;
use App\Models\Player;
use App\Models\PlayerBadge;
use App\Models\PointsTransaction;
use App\Services\Gamification\BadgeEvaluator;
use App\Services\Gamification\ChallengeService;
use App\Services\Gamification\LeaderboardService;
use App\Services\Gamification\LevelService;
use App\Services\Gamification\PointsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlayerGamificationController extends ApiController
{
    public function __construct(
        private PointsService $points,
        private LevelService $levels,
        private BadgeEvaluator $badges,
        private ChallengeService $challenges,
    ) {
    }

    /** GET /player/gamification (also awards the daily login rule once per day, idempotent). */
    public function show(Request $request): JsonResponse
    {
        $player = $this->player($request);
        $this->points->award($player, 'login.daily', 'daily_login', (int) now()->format('Ymd'));

        $totals = $this->points->totals($player->id);
        $level = $this->levels->forXp($totals['xp'], (int) $player->gym_id);

        $earned = PlayerBadge::with('badge')->where('player_id', $player->id)->latest('awarded_at')->get()
            ->filter(fn ($pb) => $pb->badge);
        $cache = [];
        $locked = Badge::where('is_active', true)->where('is_secret', false)
            ->whereNotIn('id', $earned->pluck('badge_id')->all())->orderBy('sort_order')->get()
            ->map(fn (Badge $b) => array_merge(BadgeResource::make($b)->resolve($request), [
                'progress' => $this->badges->progress($player, $b, $cache),
            ]));

        return $this->success([
            'points' => $totals['points'],
            'xp' => $totals['xp'],
            'level' => $level['current'],
            'next_level' => $level['next'],
            'level_progress' => $level['progress'],
            'badges' => [
                'earned' => $earned->map(fn ($pb) => array_merge(BadgeResource::make($pb->badge)->resolve($request), [
                    'awarded_at' => $pb->awarded_at?->toIso8601String(),
                ]))->values(),
                'locked' => $locked->values(),
                'earned_count' => $earned->count(),
                'total_count' => $earned->count() + $locked->count(),
            ],
            'recent_transactions' => PointsTransaction::where('player_id', $player->id)->latest('id')->limit(10)->get()
                ->map(fn ($t) => $this->tx($t))->values(),
            'leaderboard_opt_in' => LeaderboardService::optedIn($player),
        ]);
    }

    public function transactions(Request $request): JsonResponse
    {
        $player = $this->player($request);
        $page = PointsTransaction::where('player_id', $player->id)->latest('id')
            ->paginate(max(1, min(100, (int) $request->query('per_page', 20))));
        $page->setCollection($page->getCollection()->map(fn ($t) => $this->tx($t)));

        return $this->paginated($page);
    }

    /** PUT /player/gamification/privacy {leaderboard_opt_in: bool} */
    public function privacy(Request $request): JsonResponse
    {
        $data = $request->validate(['leaderboard_opt_in' => ['required', 'boolean']]);
        $player = $this->player($request);
        $prefs = $player->preferences ?? [];
        $prefs['leaderboard_opt_in'] = (bool) $data['leaderboard_opt_in'];
        $player->forceFill(['preferences' => $prefs])->save();

        return $this->success(['leaderboard_opt_in' => (bool) $data['leaderboard_opt_in']], __('api.saved'));
    }

    /** GET /player/challenges?scope=available|mine|completed */
    public function challenges(Request $request): JsonResponse
    {
        $request->validate(['scope' => ['nullable', 'in:available,mine,completed']]);
        $player = $this->player($request);
        $scope = $request->query('scope', 'available');
        $mineIds = ChallengeParticipant::where('player_id', $player->id)->pluck('challenge_id')->all();
        $joinedIds = ChallengeParticipant::where('player_id', $player->id)->whereNotNull('joined_at')->pluck('challenge_id')->all();

        $q = Challenge::withCount(['participants' => fn ($p) => $p->whereNotNull('joined_at')])
            ->when($scope === 'available', fn ($q) => $q->where('status', 'active')->where('ends_at', '>', now())
                ->where(fn ($w) => $w->where('visibility', 'public')->orWhereIn('id', $mineIds)))
            ->when($scope === 'mine', fn ($q) => $q->whereIn('id', $joinedIds)->whereIn('status', ['active', 'completed']))
            ->when($scope === 'completed', fn ($q) => $q->where('status', 'completed')->whereIn('id', $joinedIds))
            ->orderBy('ends_at');
        $page = $q->paginate(max(1, min(100, (int) $request->query('per_page', 20))));
        $this->attachMine($page->getCollection(), $player);

        return $this->paginated($page, ChallengeResource::class);
    }

    public function challenge(Request $request, int $id): JsonResponse
    {
        $player = $this->player($request);
        $challenge = $this->visibleChallenge($player, $id)
            ->load(['participants' => fn ($q) => $q->whereNotNull('joined_at')->orderByRaw('`rank` IS NULL')->orderBy('rank')->limit(10), 'participants.player.user'])
            ->loadCount(['participants' => fn ($p) => $p->whereNotNull('joined_at')]);
        $this->attachMine(collect([$challenge]), $player);

        return $this->success(ChallengeResource::make($challenge));
    }

    public function join(Request $request, int $id): JsonResponse
    {
        $player = $this->player($request);
        $challenge = $this->visibleChallenge($player, $id);
        $this->challenges->join($challenge, $player);
        $challenge->loadCount(['participants' => fn ($p) => $p->whereNotNull('joined_at')]);
        $this->attachMine(collect([$challenge]), $player);

        return $this->success(ChallengeResource::make($challenge), __('billing.gamification.joined'));
    }

    public function leave(Request $request, int $id): JsonResponse
    {
        $player = $this->player($request);
        $this->challenges->leave($this->visibleChallenge($player, $id), $player);

        return $this->success(null, __('billing.gamification.left'));
    }

    private function visibleChallenge(Player $player, int $id): Challenge
    {
        $mineIds = ChallengeParticipant::where('player_id', $player->id)->pluck('challenge_id')->all();

        return Challenge::whereIn('status', ['active', 'completed'])
            ->where(fn ($q) => $q->where('visibility', 'public')->orWhereIn('id', $mineIds))
            ->findOrFail($id);
    }

    private function attachMine($challenges, Player $player): void
    {
        $mine = ChallengeParticipant::where('player_id', $player->id)
            ->whereIn('challenge_id', $challenges->pluck('id'))->get()->keyBy('challenge_id');
        foreach ($challenges as $c) {
            $c->setRelation('myParticipation', $mine->get($c->id));
        }
    }

    private function tx(PointsTransaction $t): array
    {
        return [
            'id' => $t->id,
            'points' => $t->points,
            'xp' => $t->xp,
            'event_key' => $t->event_key,
            'source_type' => $t->source_type,
            'source_id' => $t->source_id,
            'reason' => $t->reason,
            'created_at' => $t->created_at?->toIso8601String(),
        ];
    }

    private function player(Request $request): Player
    {
        return Player::where('user_id', $request->user()->id)->firstOrFail();
    }
}
