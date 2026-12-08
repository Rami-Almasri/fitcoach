<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Progress\ProgressPhotoRequest;
use App\Http\Resources\Progress\ProgressPhotoResource;
use App\Models\ProgressPhoto;
use App\Services\Progress\PlayerAccess;
use App\Services\Progress\ProgressPhotoService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProgressPhotoController extends ApiController
{
    public function __construct(private ProgressPhotoService $photos)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $q = ListQuery::for(ProgressPhoto::query()->where('player_id', $player->id)->with('media'), $request)
            ->filters(['pose' => 'exact', 'visibility' => 'exact', 'taken_on' => 'date_range'])
            ->sorts(['taken_on', 'created_at'], default: '-taken_on');

        return $this->paginated($q->paginate(), ProgressPhotoResource::class);
    }

    public function store(ProgressPhotoRequest $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $photo = $this->photos->upload($player, $request->file('photo'), $request->safe()->except('photo'), $request->user());

        return $this->created(new ProgressPhotoResource($photo));
    }

    public function show(Request $request, ProgressPhoto $photo): JsonResponse
    {
        $this->own($request, $photo);

        return $this->success(new ProgressPhotoResource($photo->load('media')));
    }

    /** Player controls metadata & visibility. */
    public function update(ProgressPhotoRequest $request, ProgressPhoto $photo): JsonResponse
    {
        $this->own($request, $photo);
        $photo->fill($request->safe()->only(['pose', 'custom_label', 'taken_on', 'weight_kg', 'notes', 'visibility']))->save();

        return $this->success(new ProgressPhotoResource($photo->load('media')), __('api.updated'));
    }

    public function destroy(Request $request, ProgressPhoto $photo): JsonResponse
    {
        $this->own($request, $photo);
        $this->photos->delete($photo);

        return $this->noContent();
    }

    public function compare(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $params = $this->validateCompare($request);
        $base = ProgressPhoto::query()->where('player_id', $player->id);
        ['before' => $before, 'after' => $after] = $this->photos->pickComparison($base, $params);

        return $this->success($this->photos->comparisonPayload($player, $before, $after,
            fn ($p) => (new ProgressPhotoResource($p))->resolve($request)));
    }

    public static function compareRules(): array
    {
        return [
            'before_id' => ['nullable', 'integer', 'required_with:after_id'],
            'after_id' => ['nullable', 'integer', 'required_with:before_id'],
            'pose' => ['nullable', 'in:'.implode(',', ProgressPhoto::POSES)],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ];
    }

    private function validateCompare(Request $request): array
    {
        return $request->validate(self::compareRules());
    }

    private function own(Request $request, ProgressPhoto $photo): void
    {
        abort_unless($photo->player_id === PlayerAccess::self($request->user())->id, 404);
    }
}
