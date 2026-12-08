<?php

namespace App\Http\Controllers\Api\V1\Coach\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Progress\HabitRequest;
use App\Models\Habit;
use App\Models\HabitAssignment;
use App\Models\Player;
use App\Services\Progress\GymClock;
use App\Services\Progress\HabitService;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Habit library & assignments (habits.manage); per-player view (progress.view). */
class HabitController extends ApiController
{
    public function __construct(private HabitService $habits)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(Habit::query()->withCount(['assignments' => fn ($q) => $q->where('active', true)]), $request)
            ->search(['name'])
            ->filters(['is_active' => 'bool', 'frequency' => 'exact', 'metric_key' => 'exact'])
            ->sorts(['created_at', 'updated_at'], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));
        $page = $q->paginate();
        $page->setCollection($page->getCollection()->map(fn (Habit $h) => $this->present($h)));

        return $this->paginated($page);
    }

    public function show(Habit $habit): JsonResponse
    {
        return $this->success($this->present($habit, true));
    }

    public function store(HabitRequest $request): JsonResponse
    {
        $habit = Habit::create($request->validated() + ['created_by' => $request->user()->id]);

        return $this->created($this->present($habit, true));
    }

    public function update(HabitRequest $request, Habit $habit): JsonResponse
    {
        $habit->fill($request->validated());
        if ($habit->frequency !== 'specific_days') {
            $habit->days = null;
        }
        $habit->save();

        return $this->success($this->present($habit, true), __('api.updated'));
    }

    public function destroy(Habit $habit): JsonResponse
    {
        $habit->assignments()->update(['active' => false]);
        $habit->delete();

        return $this->noContent();
    }

    /** Body: {player_ids:[..], target_override?, start_date?, end_date?} */
    public function assign(Request $request, Habit $habit): JsonResponse
    {
        $data = $request->validate([
            'player_ids' => ['required', 'array', 'min:1', 'max:200'],
            'player_ids.*' => ['integer', 'distinct'],
            'target_override' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);
        $players = PlayerAccess::ensureMany($request->user(), $data['player_ids']);
        $assignments = $this->habits->assign($habit, $players, $data, $request->user());

        return $this->success($assignments->map(fn ($a) => $this->assignmentArray($a))->values(), __('api.saved'));
    }

    public function unassign(Request $request, HabitAssignment $assignment): JsonResponse
    {
        abort_unless(PlayerAccess::coachedQuery($request->user())->whereKey($assignment->player_id)->exists(), 404);
        $assignment->forceFill(['active' => false, 'end_date' => $assignment->end_date ?? GymClock::today()->toDateString()])->save();

        return $this->success($this->assignmentArray($assignment), __('api.updated'));
    }

    /** Habits of one player with stats: GET /coach/players/{player}/habits?from&to */
    public function forPlayer(Request $request, Player $player): JsonResponse
    {
        PlayerAccess::ensure($request->user(), $player);
        $data = $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $to = $data['to'] ?? GymClock::today()->toDateString();
        $from = $data['from'] ?? GymClock::date($to)->subDays(27)->toDateString();

        return $this->success([
            'from' => $from, 'to' => $to,
            'today' => $this->habits->today($player),
            'habits' => $this->habits->history($player, $from, $to),
        ]);
    }

    private function assignmentArray(HabitAssignment $a): array
    {
        return [
            'id' => $a->id, 'habit_id' => $a->habit_id, 'player_id' => $a->player_id, 'target_override' => $a->target_override,
            'start_date' => $a->start_date?->toDateString(), 'end_date' => $a->end_date?->toDateString(), 'active' => (bool) $a->active,
        ];
    }

    private function present(Habit $h, bool $translations = false): array
    {
        return $this->habits->habitArray($h) + [
            'is_active' => $h->is_active,
            'assignments_count' => $h->assignments_count ?? null,
            'created_by' => $h->created_by,
            'translations' => $translations ? ['name' => $h->getTranslations('name'), 'description' => $h->getTranslations('description')] : null,
            'created_at' => $h->created_at?->toIso8601String(),
            'deleted_at' => $h->deleted_at?->toIso8601String(),
        ];
    }
}
