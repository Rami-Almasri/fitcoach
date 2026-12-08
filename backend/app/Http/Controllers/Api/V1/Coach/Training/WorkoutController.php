<?php

namespace App\Http\Controllers\Api\V1\Coach\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Coach\Training\Concerns\ResolvesTrainingModels;
use App\Http\Requests\Training\SaveWorkoutRequest;
use App\Http\Resources\Training\ScheduledWorkoutResource;
use App\Http\Resources\Training\WorkoutResource;
use App\Models\Program;
use App\Models\Workout;
use App\Services\Training\ProgramAssignmentService;
use App\Services\Training\WorkoutBuilderService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Workout library & templates. Mounted at /coach/workouts and /admin/workout-templates
 * (the admin mount sets route default templates_only=true).
 */
class WorkoutController extends ApiController
{
    use ResolvesTrainingModels;

    public function __construct(private WorkoutBuilderService $builder)
    {
    }

    private function templatesOnly(Request $request): bool
    {
        return (bool) $request->route('templates_only', false);
    }

    public function index(Request $request): JsonResponse
    {
        $query = $this->access()->scopeVisibleWorkouts(Workout::library(), $request->user())
            ->with(['creator:id,name', 'goal'])->withCount('exercises')
            ->when($this->templatesOnly($request), fn ($q) => $q->where('is_template', true));

        $list = ListQuery::for($query, $request)
            ->search(['name', 'template_category'])
            ->filters([
                'is_template' => 'bool', 'status' => 'exact', 'difficulty' => 'exact', 'goal_id' => 'exact',
                'template_category' => 'exact', 'created_by' => 'exact',
                'mine' => fn ($q, $v) => filter_var($v, FILTER_VALIDATE_BOOLEAN) ? $q->where('workouts.created_by', $request->user()->id) : $q,
            ])
            ->sorts(['created_at', 'updated_at', 'estimated_duration_minutes', 'name'], default: '-updated_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), WorkoutResource::class);
    }

    public function show(Request $request, int $workout): JsonResponse
    {
        $model = $this->viewableWorkout($request->user(), $workout, true);

        return $this->success($this->full($model));
    }

    public function store(SaveWorkoutRequest $request): JsonResponse
    {
        $data = $request->validated();
        $forced = ['program_id' => null, 'player_id' => null];
        if (! empty($data['program_id'])) {
            $program = Program::findOrFail($data['program_id']);
            abort_unless($this->access()->canManageProgram($request->user(), $program), 403);
            $forced = ['program_id' => $program->id, 'player_id' => null, 'is_template' => false];
        } elseif ($this->templatesOnly($request)) {
            $forced['is_template'] = true;
        }
        $workout = $this->builder->create($data, $request->user(), $forced);

        return $this->success($this->full($workout), __('training.workout_saved'), 201);
    }

    public function update(SaveWorkoutRequest $request, int $workout): JsonResponse
    {
        $model = $this->manageableWorkout($request->user(), $workout);
        $data = collect($request->validated())->except('program_id')->all();
        if ($this->templatesOnly($request)) {
            $data['is_template'] = true;
        }
        if ($model->player_id || $model->program_id) {
            unset($data['is_template'], $data['template_category']);
        }
        $model = $this->builder->update($model, $data);

        return $this->success($this->full($model), __('training.workout_saved'));
    }

    public function destroy(Request $request, int $workout): JsonResponse
    {
        $this->manageableWorkout($request->user(), $workout)->delete();

        return $this->noContent();
    }

    public function duplicate(Request $request, int $workout): JsonResponse
    {
        $source = $this->viewableWorkout($request->user(), $workout);
        $copy = $this->builder->copy($source, [
            'program_id' => null, 'player_id' => null, 'created_by' => $request->user()->id,
            'status' => $source->status === 'archived' ? 'active' : $source->status,
        ]);
        $copy->setTranslations('name', collect($source->getTranslations('name'))->map(fn ($n) => $n.' '.__('training.copy_suffix'))->all())->save();

        return $this->success($this->full($copy), __('training.workout_duplicated'), 201);
    }

    public function archive(Request $request, int $workout): JsonResponse
    {
        $model = $this->manageableWorkout($request->user(), $workout);
        $model->forceFill(['status' => 'archived'])->save();

        return $this->success(new WorkoutResource($model), __('training.workout_archived'));
    }

    public function restore(Request $request, int $workout): JsonResponse
    {
        $model = $this->manageableWorkout($request->user(), $workout, true);
        if ($model->trashed()) {
            $model->restore();
        }
        if ($model->status === 'archived') {
            $model->forceFill(['status' => 'active'])->save();
        }

        return $this->success(new WorkoutResource($model), __('training.workout_restored'));
    }

    /** Non-destructive conversion: creates a copy as template (to=template) or regular workout (to=workout). */
    public function convert(Request $request, int $workout): JsonResponse
    {
        $data = $request->validate([
            'to' => ['required', 'in:template,workout'],
            'template_category' => ['nullable', 'string', 'max:64'],
        ]);
        $source = $this->viewableWorkout($request->user(), $workout);
        $toTemplate = $data['to'] === 'template';
        $copy = $this->builder->copy($source, [
            'program_id' => null, 'player_id' => null, 'created_by' => $request->user()->id,
            'is_template' => $toTemplate, 'status' => 'active',
            'template_category' => $toTemplate ? ($data['template_category'] ?? $source->template_category) : null,
        ]);

        return $this->success($this->full($copy), __('training.workout_converted'), 201);
    }

    /** Assign a single workout to a player on a date (snapshot copy + scheduled workout). */
    public function assign(Request $request, int $workout, ProgramAssignmentService $assignments): JsonResponse
    {
        $data = $request->validate([
            'player_id' => ['required', 'integer'],
            'date' => ['required', 'date_format:Y-m-d'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $source = $this->viewableWorkout($request->user(), $workout);
        $player = $this->coachPlayer($request->user(), (int) $data['player_id']);
        $result = $assignments->assignWorkout($source, $player, $data['date'], $request->user(), $data['notes'] ?? null);
        $scheduled = $result['scheduled']->load(['workout' => fn ($q) => $q->withCount('exercises')]);

        return $this->success(new ScheduledWorkoutResource($scheduled), __('training.workout_assigned'), $result['created'] ? 201 : 200,
            ['meta' => ['created' => $result['created']]]);
    }

    private function full(Workout $workout): array
    {
        $workout->load(array_merge(Workout::nestedRelations(), ['creator:id,name', 'goal']));

        return (new WorkoutResource($workout))->withTranslations()->resolve(request());
    }
}
