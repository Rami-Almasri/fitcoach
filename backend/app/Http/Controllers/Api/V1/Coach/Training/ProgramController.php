<?php

namespace App\Http\Controllers\Api\V1\Coach\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Coach\Training\Concerns\ResolvesTrainingModels;
use App\Http\Requests\Training\SaveProgramRequest;
use App\Http\Resources\Training\ProgramAssignmentResource;
use App\Http\Resources\Training\ProgramResource;
use App\Models\Player;
use App\Models\Program;
use App\Models\ProgramWeek;
use App\Services\Training\ProgramAssignmentService;
use App\Services\Training\ProgramBuilderService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/** Programs (mounted at /coach/programs and /admin/programs). */
class ProgramController extends ApiController
{
    use ResolvesTrainingModels;

    public function __construct(private ProgramBuilderService $builder)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = $this->access()->scopeVisiblePrograms(Program::query(), $request->user())
            ->with(['creator:id,name', 'goal', 'cover'])
            ->withCount(['assignments as active_assignments_count' => fn ($q) => $q->whereIn('status', ['active', 'paused'])]);

        $list = ListQuery::for($query, $request)
            ->search(['name'])
            ->filters([
                'is_template' => 'bool', 'status' => 'exact', 'difficulty' => 'exact', 'goal_id' => 'exact', 'created_by' => 'exact',
                'mine' => fn ($q, $v) => filter_var($v, FILTER_VALIDATE_BOOLEAN) ? $q->where('programs.created_by', $request->user()->id) : $q,
            ])
            ->sorts(['created_at', 'updated_at', 'duration_weeks', 'name'], default: '-updated_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), ProgramResource::class);
    }

    public function show(Request $request, int $program): JsonResponse
    {
        return $this->success($this->full($this->viewableProgram($request->user(), $program, true)));
    }

    public function store(SaveProgramRequest $request): JsonResponse
    {
        $program = $this->builder->create($request->validated(), $request->user());

        return $this->success($this->full($program), __('training.program_saved'), 201);
    }

    public function update(SaveProgramRequest $request, int $program): JsonResponse
    {
        $model = $this->manageableProgram($request->user(), $program);
        $model = $this->builder->update($model, $request->validated(), $request->user());

        return $this->success($this->full($model), __('training.program_saved'));
    }

    public function destroy(Request $request, int $program): JsonResponse
    {
        $this->manageableProgram($request->user(), $program)->delete();

        return $this->noContent();
    }

    public function publish(Request $request, int $program): JsonResponse
    {
        $model = $this->manageableProgram($request->user(), $program);
        if ($this->builder->workoutCount($model) === 0) {
            throw ValidationException::withMessages(['phases' => [__('training.program_empty')]]);
        }
        $model->forceFill(['status' => 'published'])->save();

        return $this->success($this->full($model), __('training.program_published'));
    }

    public function duplicate(Request $request, int $program): JsonResponse
    {
        $copy = $this->builder->duplicate($this->viewableProgram($request->user(), $program), $request->user());

        return $this->success($this->full($copy), __('training.program_duplicated'), 201);
    }

    public function archive(Request $request, int $program): JsonResponse
    {
        $model = $this->manageableProgram($request->user(), $program);
        $model->forceFill(['status' => 'archived'])->save();

        return $this->success(new ProgramResource($model), __('training.program_archived'));
    }

    public function restore(Request $request, int $program): JsonResponse
    {
        $model = $this->manageableProgram($request->user(), $program, true);
        if ($model->trashed()) {
            $model->restore();
        }
        if ($model->status === 'archived') {
            $model->forceFill(['status' => 'draft'])->save();
        }

        return $this->success(new ProgramResource($model), __('training.program_restored'));
    }

    public function addWeek(Request $request, int $program): JsonResponse
    {
        $model = $this->manageableProgram($request->user(), $program);
        $rules = SaveProgramRequest::weekRules('');
        $rules['week_number'] = ['nullable', 'integer', 'between:1,104'];
        $data = $request->validate($rules + ['phase_id' => ['nullable', 'integer']]);
        $this->assertWorkoutsUsable($model, collect($data['days'] ?? [])->flatMap(fn ($d) => collect($d['workouts'] ?? [])->pluck('workout_id'))->all());
        $this->builder->addWeek($model, $data, $request->user());

        return $this->success($this->full($model), __('training.week_added'), 201);
    }

    /** Duplicate a week into target week numbers, optionally with +x% load per week. */
    public function copyWeek(Request $request, int $program, int $week): JsonResponse
    {
        $model = $this->manageableProgram($request->user(), $program);
        $source = ProgramWeek::where('program_id', $model->id)->findOrFail($week);
        $data = $request->validate([
            'target_week_numbers' => ['required', 'array', 'min:1', 'max:52'],
            'target_week_numbers.*' => ['integer', 'between:1,104'],
            'load_increase_percent' => ['nullable', 'numeric', 'between:-50,50'],
            'cumulative' => ['sometimes', 'boolean'],
            'round_to_kg' => ['nullable', 'numeric', 'between:0,10'],
            'phase_id' => ['nullable', 'integer'],
        ]);
        $this->builder->copyWeek($model, $source, $data['target_week_numbers'], (float) ($data['load_increase_percent'] ?? 0),
            $data['cumulative'] ?? true, (float) ($data['round_to_kg'] ?? 0.5), $data['phase_id'] ?? null);

        return $this->success($this->full($model), __('training.week_copied'));
    }

    /** POST /coach/programs/{program}/assign {player_ids[], start_date, timezone?, notes?} — idempotent per player/date. */
    public function assign(Request $request, int $program, ProgramAssignmentService $assignments): JsonResponse
    {
        $model = $this->viewableProgram($request->user(), $program);
        $data = $request->validate([
            'player_ids' => ['required', 'array', 'min:1', 'max:100'],
            'player_ids.*' => ['integer', 'distinct'],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'timezone' => ['nullable', 'timezone:all'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $players = Player::with('user')->whereIn('id', $data['player_ids'])->get();
        if ($players->count() !== count(array_unique($data['player_ids']))) {
            throw ValidationException::withMessages(['player_ids' => [__('validation.exists', ['attribute' => 'player'])]]);
        }
        if ($players->contains(fn ($p) => ! $this->access()->canAccessPlayer($request->user(), $p))) {
            throw ValidationException::withMessages(['player_ids' => [__('training.player_not_accessible')]]);
        }

        $results = $assignments->assignMany($model, $players, $data['start_date'], $request->user(), $data['timezone'] ?? null, $data['notes'] ?? null);
        $items = collect($results)->map(function ($r) use ($assignments) {
            $a = $r['assignment']->load(['program', 'player.user']);
            $a->setAttribute('was_created', $r['created']);
            $a->setAttribute('progress_stats', $assignments->progress($a));

            return (new ProgramAssignmentResource($a))->resolve(request());
        });
        $anyCreated = collect($results)->contains(fn ($r) => $r['created']);

        return $this->success($items->values()->all(), __('training.program_assigned'), $anyCreated ? 201 : 200);
    }

    private function assertWorkoutsUsable(Program $program, array $ids): void
    {
        $ids = array_unique(array_map('intval', $ids));
        if (! $ids) {
            return;
        }
        $found = \App\Models\Workout::whereIn('id', $ids)->whereNull('player_id')
            ->where(fn ($q) => $q->whereNull('program_id')->orWhere('program_id', $program->id))->count();
        if ($found !== count($ids)) {
            throw ValidationException::withMessages(['days' => [__('validation.exists', ['attribute' => 'workout'])]]);
        }
    }

    private function full(Program $program): array
    {
        $program->load(array_merge(Program::nestedRelations(), ['creator:id,name']));

        return (new ProgramResource($program))->withTranslations()->resolve(request());
    }
}
