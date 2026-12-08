<?php

namespace App\Http\Controllers\Api\V1\Coach;

use App\Http\Controllers\Api\V1\Admin\AdminController;
use App\Http\Requests\Admin\Player\CoachNoteRequest;
use App\Http\Resources\Admin\CoachNoteResource;
use App\Models\CoachNote;
use App\Models\Player;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Private staff notes on a player (permission notes.manage + player relationship). */
class CoachNoteController extends AdminController
{
    public function index(Request $request, Player $player): JsonResponse
    {
        $this->authorize('manageNotes', $player);

        $query = CoachNote::query()->where('player_id', $player->id)->with('author:id,name,first_name,last_name,avatar_path');
        $list = ListQuery::for($query, $request)
            ->search(['body'])
            ->filters(['is_pinned' => 'bool', 'notable_type' => 'exact', 'notable_id' => 'exact', 'author_id' => 'exact', 'created_at' => 'date_range'])
            ->tap(fn ($q) => $q->orderByDesc('is_pinned'))
            ->sorts(['created_at', 'updated_at'], default: '-created_at');

        return $this->paginated($list->paginate(), CoachNoteResource::class);
    }

    public function store(CoachNoteRequest $request, Player $player): JsonResponse
    {
        $this->authorize('manageNotes', $player);
        $note = CoachNote::create($request->validated() + [
            'gym_id' => $player->gym_id,
            'player_id' => $player->id,
            'author_id' => $request->user()->id,
        ]);

        return $this->created(new CoachNoteResource($note->load('author')));
    }

    public function show(Player $player, int $note): JsonResponse
    {
        $this->authorize('manageNotes', $player);

        return $this->success(new CoachNoteResource($this->find($player, $note)));
    }

    public function update(CoachNoteRequest $request, Player $player, int $note): JsonResponse
    {
        $this->authorize('manageNotes', $player);
        $model = $this->find($player, $note);
        $this->authorize('update', $model);
        $model->update($request->validated());

        return $this->success(new CoachNoteResource($model), __('api.updated'));
    }

    public function destroy(Player $player, int $note): JsonResponse
    {
        $this->authorize('manageNotes', $player);
        $model = $this->find($player, $note);
        $this->authorize('delete', $model);
        $model->delete();

        return $this->noContent();
    }

    private function find(Player $player, int $id): CoachNote
    {
        return CoachNote::query()->where('player_id', $player->id)->with('author')->findOrFail($id);
    }
}
