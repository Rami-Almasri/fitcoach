<?php

namespace App\Http\Controllers\Api\V1\Coach\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\AiDraftRequest;
use App\Http\Resources\Cms\AiDraftResource;
use App\Jobs\GenerateAiDraft;
use App\Models\AiDraft;
use App\Models\Player;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Coach → AI drafts (feature `ai`). Drafts are suggestions only: accepting returns the payload for the
 * coach to edit in the builder — nothing is ever applied to a player automatically.
 */
class AiDraftController extends ApiController
{
    private function own(Request $request, AiDraft $draft): AiDraft
    {
        abort_unless($draft->user_id === $request->user()->id, 404);

        return $draft;
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(AiDraft::query()->where('user_id', $request->user()->id), $request)
            ->filters(['type' => 'exact', 'status' => 'exact', 'player_id' => 'exact'])
            ->sorts(['created_at'], default: '-created_at');

        return $this->paginated($q->paginate(), AiDraftResource::class);
    }

    public function store(AiDraftRequest $request): JsonResponse
    {
        $playerId = $request->validated('player_id');
        if ($playerId) {
            $player = Player::query()->findOrFail($playerId);
            abort_unless($player->isAccessibleBy($request->user()->loadMissing('coach')), 403);
        }

        $draft = AiDraft::create([
            'user_id' => $request->user()->id,
            'player_id' => $playerId,
            'type' => $request->validated('type'),
            'input' => $request->validated('input', []) ?: [],
            'status' => 'pending',
        ]);
        GenerateAiDraft::dispatch($draft->id);

        return $this->success(new AiDraftResource($draft->fresh()), null, 202);
    }

    public function show(Request $request, AiDraft $draft): JsonResponse
    {
        return $this->success(new AiDraftResource($this->own($request, $draft)));
    }

    /** Marks the draft accepted and returns its payload for the builder. Never applies anything. */
    public function accept(Request $request, AiDraft $draft): JsonResponse
    {
        $this->own($request, $draft);
        if (! in_array($draft->status, ['ready', 'accepted'], true)) {
            return $this->error(__('cms.ai_not_ready'), 422, ['status' => [__('cms.ai_not_ready')]]);
        }
        $draft->update(['status' => 'accepted', 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);

        return $this->success([
            'draft' => (new AiDraftResource($draft))->resolve($request),
            'payload' => $draft->output,
            'applied' => false,
            'next_step' => 'open_in_builder',
        ], __('cms.ai_accepted'));
    }

    public function discard(Request $request, AiDraft $draft): JsonResponse
    {
        $this->own($request, $draft)->update(['status' => 'discarded', 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);

        return $this->success(new AiDraftResource($draft), __('api.updated'));
    }
}
