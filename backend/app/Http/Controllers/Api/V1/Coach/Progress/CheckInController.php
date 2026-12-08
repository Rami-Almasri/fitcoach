<?php

namespace App\Http\Controllers\Api\V1\Coach\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Progress\CheckInResource;
use App\Models\CheckIn;
use App\Services\Progress\CheckInService;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Submissions of the coach's players (checkins.view). */
class CheckInController extends ApiController
{
    public function __construct(private CheckInService $checkIns)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(CheckIn::query()
            ->whereIn('player_id', PlayerAccess::coachedQuery($request->user())->select('id'))
            ->with(['player.user:id,name,avatar_path', 'form']), $request)
            ->filters(['status' => 'in', 'player_id' => 'exact', 'form_id' => 'exact', 'due_at' => 'date_range', 'submitted_at' => 'date_range'])
            ->sorts(['due_at', 'submitted_at', 'created_at'], default: '-due_at');

        return $this->paginated($q->paginate(), CheckInResource::class);
    }

    public function show(Request $request, CheckIn $checkIn): JsonResponse
    {
        $this->ensure($request, $checkIn);

        return $this->success(new CheckInResource($checkIn->load(['player.user:id,name,avatar_path', 'form.questions', 'answers.media', 'reviewer:id,name'])));
    }

    public function review(Request $request, CheckIn $checkIn): JsonResponse
    {
        $this->ensure($request, $checkIn);
        $data = $request->validate(['feedback' => ['nullable', 'string', 'max:5000']]);
        $checkIn = $this->checkIns->review($checkIn, $data['feedback'] ?? null, $request->user());

        return $this->success(new CheckInResource($checkIn->load(['player.user:id,name,avatar_path', 'form', 'reviewer:id,name'])), __('api.saved'));
    }

    private function ensure(Request $request, CheckIn $checkIn): void
    {
        $checkIn->loadMissing('player');
        abort_unless($checkIn->player && PlayerAccess::canAccess($request->user(), $checkIn->player), 404);
    }
}
