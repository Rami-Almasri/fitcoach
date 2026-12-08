<?php

namespace App\Http\Controllers\Api\V1\Coach\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Player\Progress\ProgressPhotoController;
use App\Http\Resources\Progress\ProgressPhotoResource;
use App\Models\Player;
use App\Models\ProgressPhoto;
use App\Services\Progress\PlayerAccess;
use App\Services\Progress\ProgressPhotoService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coach view of a player's progress photos (photos.view; private photos are never shown). */
class PlayerPhotoController extends ApiController
{
    public function __construct(private ProgressPhotoService $photos)
    {
    }

    public function index(Request $request, Player $player): JsonResponse
    {
        PlayerAccess::ensure($request->user(), $player);
        $q = ListQuery::for($this->photos->staffQuery($player)->with('media'), $request)
            ->filters(['pose' => 'exact', 'taken_on' => 'date_range'])
            ->sorts(['taken_on', 'created_at'], default: '-taken_on');

        return $this->paginated($q->paginate(), ProgressPhotoResource::class);
    }

    public function show(Request $request, Player $player, ProgressPhoto $photo): JsonResponse
    {
        PlayerAccess::ensure($request->user(), $player);
        abort_unless($photo->player_id === $player->id, 404);
        abort_unless($this->photos->visibleToStaff($request->user(), $photo, $player), 403, __('progress.photo_not_visible'));

        return $this->success(new ProgressPhotoResource($photo->load('media')));
    }

    public function compare(Request $request, Player $player): JsonResponse
    {
        PlayerAccess::ensure($request->user(), $player);
        $params = $request->validate(ProgressPhotoController::compareRules());
        ['before' => $before, 'after' => $after] = $this->photos->pickComparison($this->photos->staffQuery($player), $params);

        return $this->success($this->photos->comparisonPayload($player, $before, $after,
            fn ($p) => (new ProgressPhotoResource($p))->resolve($request)));
    }
}
