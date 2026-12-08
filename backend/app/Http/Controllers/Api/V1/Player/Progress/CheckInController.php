<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Progress\CheckInResource;
use App\Models\CheckIn;
use App\Services\Progress\CheckInService;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckInController extends ApiController
{
    public function __construct(private CheckInService $checkIns)
    {
    }

    /** ?scope=pending (open check-ins, soonest first) | history (submitted/reviewed/missed). */
    public function index(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $scope = $request->query('scope');
        $base = CheckIn::query()->where('player_id', $player->id)->with('form')
            ->when($scope === 'pending', fn ($q) => $q->whereIn('status', CheckIn::OPEN))
            ->when($scope === 'history', fn ($q) => $q->whereNotIn('status', CheckIn::OPEN));
        $q = ListQuery::for($base, $request)
            ->filters(['status' => 'in', 'due_at' => 'date_range'])
            ->sorts(['due_at', 'submitted_at'], default: $scope === 'pending' ? 'due_at' : '-due_at');

        return $this->paginated($q->paginate(), CheckInResource::class, ['streak' => $this->checkIns->streak($player)]);
    }

    public function show(Request $request, CheckIn $checkIn): JsonResponse
    {
        $this->own($request, $checkIn);

        return $this->success(new CheckInResource($checkIn->load(['form.questions', 'answers.media', 'reviewer:id,name'])));
    }

    /**
     * Body (JSON or multipart): answers[<question_id>] = value; photo questions take an image file.
     */
    public function submit(Request $request, CheckIn $checkIn): JsonResponse
    {
        $this->own($request, $checkIn);
        $request->validate(['answers' => ['present', 'array']]);
        $answers = array_replace((array) $request->input('answers', []), (array) ($request->file('answers') ?? []));
        $checkIn = $this->checkIns->submit($checkIn, $answers, $request->user());

        return $this->success(new CheckInResource($checkIn->load(['form.questions', 'answers.media'])), __('api.saved'));
    }

    private function own(Request $request, CheckIn $checkIn): void
    {
        abort_unless($checkIn->player_id === PlayerAccess::self($request->user())->id, 404);
    }
}
