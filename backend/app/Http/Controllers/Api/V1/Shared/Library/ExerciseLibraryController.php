<?php

namespace App\Http\Controllers\Api\V1\Shared\Library;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Library\ExerciseDetailResource;
use App\Http\Resources\Library\ExerciseResource;
use App\Http\Resources\Library\MuscleGroupResource;
use App\Models\BodyRegion;
use App\Models\Exercise;
use App\Models\MuscleGroup;
use App\Services\Exercises\ExerciseQuery;
use App\Services\Exercises\ExerciseService;
use App\Services\Exercises\LibraryReadService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Read endpoints of the exercise library for every authenticated portal (admin, coach, player).
 * Non-managers only ever see published exercises. Lookups and the body map are cached per gym + locale.
 */
class ExerciseLibraryController extends ApiController
{
    public function __construct(
        protected ExerciseQuery $query,
        protected LibraryReadService $read,
    ) {
    }

    /** Whether the caller may see unpublished rows (managers of the library). */
    protected function isManager(Request $request): bool
    {
        $user = $request->user();

        return $user && ($user->is_super_admin || $user->can('exercises.update'));
    }

    public function exercises(Request $request): JsonResponse
    {
        return $this->paginated($this->query->paginate($request, $this->isManager($request), $this->isPublic()), ExerciseResource::class);
    }

    public function exercise(Request $request, string $idOrSlug): JsonResponse
    {
        $manager = $this->isManager($request) && ! $this->isPublic();
        $query = Exercise::query()->with(ExerciseService::detailRelations(publishedOnly: ! $manager));
        if (! $manager) {
            $query->where('status', 'published');
        }
        $exercise = $this->findByIdOrSlug($query, $idOrSlug);

        return $this->success(ExerciseDetailResource::make($exercise));
    }

    public function filters(Request $request): JsonResponse
    {
        return $this->success($this->read->filters($this->isManager($request) && ! $this->isPublic()));
    }

    public function muscles(Request $request): JsonResponse
    {
        $region = $request->query('region');

        return $this->success($this->read->muscles(
            $request->boolean('tree'),
            in_array($region, MuscleGroup::REGIONS, true) ? $region : null,
        ));
    }

    /** Muscle detail with children, body regions, parent, exercise count and a preview of top exercises. */
    public function muscle(Request $request, string $idOrSlug): JsonResponse
    {
        $muscle = $this->findByIdOrSlug(
            MuscleGroup::active()->with(['parent', 'children' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order'), 'bodyRegions']),
            $idOrSlug
        );
        $ids = $this->query->withDescendants([$muscle->id]);
        $preview = Exercise::query()->with(ExerciseService::listRelations())
            ->where('status', 'published')
            ->whereHas('muscles', fn (Builder $q) => $q->whereIn('muscle_groups.id', $ids)->where('exercise_muscle.role', 'primary'))
            ->orderByDesc('usage_count')->orderBy('id')->limit(12)->get();
        $count = Exercise::query()->where('status', 'published')
            ->whereHas('muscles', fn (Builder $q) => $q->whereIn('muscle_groups.id', $ids))->count();

        $request->attributes->set('library.target_muscles', $ids);
        $data = MuscleGroupResource::make($muscle)->resolve($request);
        $data['exercise_count'] = $count;
        $data['exercises'] = ExerciseResource::collection($preview)->resolve($request);

        return $this->success($data);
    }

    /** GET /muscles/{muscle}/exercises?role=primary|secondary|stabilizer — paginated, with `target` activation info. */
    public function muscleExercises(Request $request, string $idOrSlug): JsonResponse
    {
        $muscle = $this->findByIdOrSlug(MuscleGroup::active(), $idOrSlug);
        $role = $this->role($request);
        $ids = $this->query->withDescendants([$muscle->id]);
        $request->attributes->set('library.target_muscles', $ids);

        return $this->paginated(
            $this->query->paginate($request, $this->isManager($request), $this->isPublic(), $ids, $role),
            ExerciseResource::class,
            ['muscle' => ['id' => $muscle->id, 'slug' => $muscle->slug, 'name' => $muscle->getTranslation('name', app()->getLocale())]]
        );
    }

    /** GET /body-map?view=front|back */
    public function bodyMap(Request $request): JsonResponse
    {
        $view = $request->query('view');
        if ($view !== null && ! in_array($view, BodyRegion::VIEWS, true)) {
            return $this->error(__('api.validation_failed'), 422, ['view' => ['The view must be one of: '.implode(', ', BodyRegion::VIEWS).'.']]);
        }

        return $this->success($this->read->bodyMap($view));
    }

    /** GET /body-regions?view=front — same regions as the body map (cached). */
    public function bodyRegions(Request $request): JsonResponse
    {
        return $this->success($this->read->bodyMap($request->query('view'))['regions']);
    }

    /** GET /body-map/regions/{region}/exercises?role= */
    public function regionExercises(Request $request, string $idOrSlug): JsonResponse
    {
        $region = $this->findByIdOrSlug(BodyRegion::active(), $idOrSlug);
        $ids = $this->read->regionMuscleIds($region);
        $request->attributes->set('library.target_muscles', $ids);

        return $this->paginated(
            $this->query->paginate($request, $this->isManager($request), $this->isPublic(), $ids, $this->role($request)),
            ExerciseResource::class,
            ['region' => ['id' => $region->id, 'slug' => $region->slug, 'svg_id' => $region->svg_id, 'view' => $region->view,
                'name' => $region->getTranslation('name', app()->getLocale())]]
        );
    }

    public function equipment(): JsonResponse
    {
        return $this->success($this->read->equipment());
    }

    public function categories(): JsonResponse
    {
        return $this->success($this->read->categories());
    }

    public function movementPatterns(): JsonResponse
    {
        return $this->success($this->read->movementPatterns());
    }

    protected function isPublic(): bool
    {
        return false;
    }

    protected function role(Request $request): ?string
    {
        $data = $request->validate(['role' => ['nullable', Rule::in(Exercise::MUSCLE_ROLES)]]);

        return $data['role'] ?? null;
    }

    /** Resolve by numeric id or slug. Gym rows win over platform rows with the same slug (gym overrides). */
    protected function findByIdOrSlug(Builder $query, string $idOrSlug): Model
    {
        if (ctype_digit($idOrSlug)) {
            return $query->whereKey((int) $idOrSlug)->firstOrFail();
        }

        return $query->where('slug', $idOrSlug)->orderByRaw($query->getModel()->qualifyColumn('gym_id').' IS NULL')->firstOrFail();
    }
}
