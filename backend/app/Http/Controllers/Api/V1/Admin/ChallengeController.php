<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Gamification\ChallengeRequest;
use App\Http\Resources\Gamification\ChallengeResource;
use App\Models\Challenge;
use App\Models\ChallengeParticipant;
use App\Models\Coach;
use App\Models\Player;
use App\Rules\BelongsToTenant;
use App\Services\Gamification\ChallengeService;
use App\Services\Media\MediaService;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Challenges for admins (all gym challenges) and coaches (only challenges they created; they may invite
 * only their own players). The coach variant is selected by the `coach/*` route prefix.
 */
class ChallengeController extends ApiController
{
    public function __construct(private ChallengeService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for($this->scoped($request)->withCount(['participants' => fn ($p) => $p->whereNotNull('joined_at')])->with('creator'), $request)
            ->search(['name'])
            ->filters(['status' => 'in', 'metric' => 'exact', 'visibility' => 'exact', 'ends_at' => 'date_range'])
            ->sorts(['created_at', 'starts_at', 'ends_at'], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($q->paginate(), ChallengeResource::class);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $challenge = $this->find($request, $id)->load([
            'creator',
            'participants' => fn ($q) => $q->whereNotNull('joined_at')->orderByRaw('`rank` IS NULL')->orderBy('rank')->limit(100),
            'participants.player.user',
        ])->loadCount(['participants' => fn ($p) => $p->whereNotNull('joined_at')]);

        return $this->success(ChallengeResource::make($challenge));
    }

    public function store(ChallengeRequest $request, MediaService $media): JsonResponse
    {
        $data = $request->safe()->except('cover_image');
        $user = $request->user();
        $data['created_by'] = $user->id;
        $data['coach_id'] = $this->isCoach($request) ? Coach::where('user_id', $user->id)->value('id') : null;
        $data['status'] ??= 'draft';
        if ($request->hasFile('cover_image')) {
            $data['cover_image_path'] = $media->storePublicImage($request->file('cover_image'), 'gyms/'.tenant()->id().'/challenges');
        }
        $challenge = Challenge::create($data);

        return $this->created(ChallengeResource::make($challenge->load('creator')));
    }

    public function update(ChallengeRequest $request, int $id, MediaService $media): JsonResponse
    {
        $challenge = $this->find($request, $id);
        $data = $request->safe()->except('cover_image');
        if ($request->hasFile('cover_image')) {
            $data['cover_image_path'] = $media->storePublicImage($request->file('cover_image'), 'gyms/'.tenant()->id().'/challenges');
        }
        if (isset($data['ends_at']) && ! isset($data['starts_at']) && $challenge->starts_at && strtotime($data['ends_at']) <= $challenge->starts_at->getTimestamp()) {
            throw ValidationException::withMessages(['ends_at' => [__('validation.after', ['attribute' => 'ends at', 'date' => 'starts at'])]]);
        }
        if (($data['status'] ?? null) === 'completed') {
            unset($data['status']); // completion goes through finalize (rewards)
        }
        $challenge->update($data);
        if ($challenge->status === 'active' && $challenge->wasChanged(['metric', 'target_value', 'starts_at', 'ends_at', 'status'])) {
            $this->service->refresh($challenge);
        }

        return $this->success(ChallengeResource::make($challenge->fresh('creator')), __('api.updated'));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->find($request, $id)->delete();

        return $this->noContent();
    }

    /** POST {player_ids: [..]}: invite players (coach: own players only). */
    public function invite(Request $request, int $id): JsonResponse
    {
        $challenge = $this->find($request, $id);
        $data = $request->validate([
            'player_ids' => ['required', 'array', 'min:1', 'max:500'],
            'player_ids.*' => ['integer', BelongsToTenant::for(Player::class)],
        ]);
        if ($this->isCoach($request) && ! $request->user()->can('players.view_all')) {
            $coachId = Coach::where('user_id', $request->user()->id)->value('id');
            $foreign = Player::whereIn('id', $data['player_ids'])
                ->where(fn ($q) => $q->whereNull('coach_id')->orWhere('coach_id', '!=', $coachId))->exists();
            if ($foreign) {
                throw ValidationException::withMessages(['player_ids' => [__('billing.gamification.not_your_player')]]);
            }
        }

        return $this->success(['invited' => $this->service->invite($challenge, $data['player_ids'])], __('api.saved'));
    }

    /** Manual progress for custom-metric challenges: {player_id, progress}. */
    public function progress(Request $request, int $id): JsonResponse
    {
        $challenge = $this->find($request, $id);
        $data = $request->validate([
            'player_id' => ['required', 'integer', BelongsToTenant::for(Player::class)],
            'progress' => ['required', 'numeric', 'min:0', 'max:100000000'],
        ]);
        $p = $this->service->setProgress($challenge, Player::findOrFail($data['player_id']), (float) $data['progress']);

        return $this->success([
            'player_id' => $p->player_id, 'progress' => (float) $p->progress, 'rank' => $p->rank,
            'completed_at' => $p->completed_at?->toIso8601String(),
        ], __('api.saved'));
    }

    public function removeParticipant(Request $request, int $id, int $playerId): JsonResponse
    {
        $challenge = $this->find($request, $id);
        ChallengeParticipant::where('challenge_id', $challenge->id)->where('player_id', $playerId)->firstOrFail()->delete();
        $this->service->rank($challenge);

        return $this->noContent();
    }

    public function finalize(Request $request, int $id): JsonResponse
    {
        $challenge = $this->service->finalize($this->find($request, $id));

        return $this->success(ChallengeResource::make($challenge->fresh('creator')), __('api.saved'));
    }

    private function scoped(Request $request): Builder
    {
        return Challenge::query()->when($this->isCoach($request), fn ($q) => $q->where('created_by', $request->user()->id));
    }

    private function find(Request $request, int $id): Challenge
    {
        return $this->scoped($request)->findOrFail($id);
    }

    private function isCoach(Request $request): bool
    {
        return $request->is('api/v1/coach/*');
    }
}
