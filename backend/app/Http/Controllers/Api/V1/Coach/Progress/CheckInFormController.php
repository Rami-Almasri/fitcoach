<?php

namespace App\Http\Controllers\Api\V1\Coach\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Progress\CheckInFormRequest;
use App\Http\Resources\Progress\CheckInFormResource;
use App\Models\CheckInAssignment;
use App\Models\CheckInForm;
use App\Services\Progress\CheckInFormService;
use App\Services\Progress\CheckInService;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Check-in form builder (checkins.manage). Forms are shared by the gym's coaching staff. */
class CheckInFormController extends ApiController
{
    public function __construct(private CheckInFormService $forms, private CheckInService $checkIns)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(CheckInForm::query()->withCount(['questions', 'assignments' => fn ($q) => $q->where('active', true)]), $request)
            ->search(['name'])
            ->filters(['is_active' => 'bool', 'frequency' => 'exact', 'created_by' => 'exact'])
            ->sorts(['created_at', 'updated_at'], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($q->paginate(), CheckInFormResource::class);
    }

    public function show(CheckInForm $checkInForm): JsonResponse
    {
        return $this->success(new CheckInFormResource($checkInForm->load('questions')));
    }

    public function store(CheckInFormRequest $request): JsonResponse
    {
        return $this->created(new CheckInFormResource($this->forms->save(null, $request->validated(), $request->user())));
    }

    public function update(CheckInFormRequest $request, CheckInForm $checkInForm): JsonResponse
    {
        return $this->success(new CheckInFormResource($this->forms->save($checkInForm, $request->validated(), $request->user())), __('api.updated'));
    }

    public function destroy(CheckInForm $checkInForm): JsonResponse
    {
        $checkInForm->assignments()->update(['active' => false]);
        $checkInForm->delete();

        return $this->noContent();
    }

    public function reorder(Request $request, CheckInForm $checkInForm): JsonResponse
    {
        $data = $request->validate(['question_ids' => ['required', 'array', 'min:1'], 'question_ids.*' => ['integer', 'distinct']]);

        return $this->success(new CheckInFormResource($this->forms->reorder($checkInForm, $data['question_ids'])), __('api.saved'));
    }

    public function duplicate(Request $request, CheckInForm $checkInForm): JsonResponse
    {
        return $this->created(new CheckInFormResource($this->forms->duplicate($checkInForm, $request->user())));
    }

    /** Body: {player_ids: [..], start_date?: Y-m-d} */
    public function assign(Request $request, CheckInForm $checkInForm): JsonResponse
    {
        $data = $request->validate([
            'player_ids' => ['required', 'array', 'min:1', 'max:200'],
            'player_ids.*' => ['integer', 'distinct'],
            'start_date' => ['nullable', 'date'],
        ]);
        abort_unless($checkInForm->is_active, 422, __('progress.checkin_not_open'));
        $players = PlayerAccess::ensureMany($request->user(), $data['player_ids']);
        $assignments = $this->checkIns->assign($checkInForm, $players, $data['start_date'] ?? null, $request->user());

        return $this->success($assignments->map(fn ($a) => $this->assignmentArray($a))->values(), __('api.saved'));
    }

    public function assignments(Request $request, CheckInForm $checkInForm): JsonResponse
    {
        $q = ListQuery::for(CheckInAssignment::query()->where('form_id', $checkInForm->id)
            ->whereIn('player_id', PlayerAccess::coachedQuery($request->user())->select('id'))
            ->with('player.user:id,name,avatar_path'), $request)
            ->filters(['active' => 'bool'])
            ->sorts(['created_at', 'next_due_at'], default: '-created_at');
        $page = $q->paginate();
        $page->setCollection($page->getCollection()->map(fn ($a) => $this->assignmentArray($a)));

        return $this->paginated($page);
    }

    public function unassign(Request $request, CheckInAssignment $assignment): JsonResponse
    {
        abort_unless(PlayerAccess::coachedQuery($request->user())->whereKey($assignment->player_id)->exists(), 404);
        $assignment->forceFill(['active' => false])->save();

        return $this->success($this->assignmentArray($assignment), __('api.updated'));
    }

    private function assignmentArray(CheckInAssignment $a): array
    {
        return [
            'id' => $a->id,
            'form_id' => $a->form_id,
            'player_id' => $a->player_id,
            'player' => $a->relationLoaded('player') && $a->player ? ['id' => $a->player->id, 'name' => $a->player->relationLoaded('user') ? $a->player->user?->name : null] : null,
            'start_date' => $a->start_date?->toDateString(),
            'next_due_at' => $a->next_due_at?->toIso8601String(),
            'active' => (bool) $a->active,
        ];
    }
}
