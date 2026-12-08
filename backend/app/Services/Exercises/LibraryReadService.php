<?php

namespace App\Services\Exercises;

use App\Http\Resources\Library\BodyRegionResource;
use App\Http\Resources\Library\LookupResource;
use App\Http\Resources\Library\MuscleGroupResource;
use App\Models\BodyRegion;
use App\Models\Equipment;
use App\Models\Exercise;
use App\Models\ExerciseCategory;
use App\Models\MovementPattern;
use App\Models\MuscleGroup;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Support\Facades\DB;

/**
 * Cached, tenant + locale aware read models for the library lookups and the body map.
 * Lookup lists are bounded catalogues (hard cap MAX_LOOKUP rows) returned whole so UIs can build pickers/facets.
 */
class LibraryReadService
{
    public const MAX_LOOKUP = 500;

    public function __construct(
        private ExerciseLibraryCache $cache,
        private TenantContext $tenant,
        private ExerciseQuery $exerciseQuery,
        private ExercisePrescriptionSchema $schema,
    ) {
    }

    public function muscles(bool $tree = false, ?string $region = null): array
    {
        return $this->cache->remember('muscles', compact('tree', 'region'), function () use ($tree, $region) {
            $muscles = MuscleGroup::active()
                ->when($region, fn ($q) => $q->where('region', $region))
                ->orderBy('sort_order')->orderBy('id')
                ->limit(self::MAX_LOOKUP)->get();
            $rows = MuscleGroupResource::collection($muscles)->resolve(request());
            if (! $tree) {
                return $rows;
            }
            $byParent = collect($rows)->groupBy(fn ($m) => $m['parent_id'] ?? 0);
            $ids = collect($rows)->pluck('id')->all();
            $build = function ($parentId) use (&$build, $byParent) {
                return collect($byParent->get($parentId, []))->map(fn ($m) => $m + ['children' => $build($m['id'])])->values()->all();
            };
            // Roots: no parent, or parent inactive/invisible.
            $roots = collect($rows)->filter(fn ($m) => ! $m['parent_id'] || ! in_array($m['parent_id'], $ids, true))->pluck('id');

            return $roots->map(fn ($id) => collect($rows)->firstWhere('id', $id) + ['children' => $build($id)])->values()->all();
        });
    }

    public function equipment(): array
    {
        return $this->lookup('equipment', Equipment::class);
    }

    public function categories(): array
    {
        return $this->lookup('categories', ExerciseCategory::class);
    }

    public function movementPatterns(): array
    {
        return $this->lookup('patterns', MovementPattern::class);
    }

    /** Body map: regions of a view with their muscles and the number of visible published exercises hitting them. */
    public function bodyMap(?string $view): array
    {
        $view = in_array($view, BodyRegion::VIEWS, true) ? $view : null;

        return $this->cache->remember('body-map', ['view' => $view], function () use ($view) {
            $regions = BodyRegion::active()
                ->when($view, fn ($q) => $q->where('view', $view))
                ->with(['muscles' => fn ($q) => $q->where('muscle_groups.is_active', true)->orderBy('sort_order')])
                ->orderBy('view')->orderBy('sort_order')->orderBy('id')
                ->limit(self::MAX_LOOKUP)->get();

            $exercisesByMuscle = $this->publishedExercisesByMuscle();
            $children = MuscleGroup::active()->whereNotNull('parent_id')->get(['id', 'parent_id'])->groupBy('parent_id');

            $rows = [];
            foreach ($regions as $region) {
                $row = BodyRegionResource::make($region)->resolve(request());
                unset($row['is_active'], $row['sort_order']);
                $muscleIds = $this->expand($region->muscles->pluck('id')->all(), $children);
                $exerciseIds = [];
                foreach ($muscleIds as $id) {
                    foreach ($exercisesByMuscle[$id] ?? [] as $exerciseId) {
                        $exerciseIds[$exerciseId] = true;
                    }
                }
                $row['muscle_ids'] = $muscleIds;
                $row['exercise_count'] = count($exerciseIds);
                $rows[] = $row;
            }

            return [
                'view' => $view,
                'views' => BodyRegion::active()->distinct()->orderBy('view')->pluck('view')->values()->all(),
                'regions' => $rows,
            ];
        });
    }

    /** All filter facets for the exercise browser in one payload. */
    public function filters(bool $manager): array
    {
        return $this->cache->remember('filters', ['manager' => $manager], fn () => array_filter([
            'muscles' => $this->muscles(true),
            'equipment' => $this->equipment(),
            'categories' => $this->categories(),
            'movement_patterns' => $this->movementPatterns(),
            'difficulties' => Exercise::DIFFICULTIES,
            'tracking_types' => $this->schema->all(),
            'mechanics' => Exercise::MECHANICS,
            'laterality' => Exercise::LATERALITIES,
            'forces' => Exercise::FORCES,
            'muscle_roles' => Exercise::MUSCLE_ROLES,
            'statuses' => $manager ? Exercise::STATUSES : null,
            'sorts' => ['name', '-name', 'created_at', '-created_at', '-usage_count', 'difficulty'],
        ], fn ($v) => $v !== null));
    }

    /** Muscle ids of a region expanded with descendants (used for region → exercises). */
    public function regionMuscleIds(BodyRegion $region): array
    {
        return $this->exerciseQuery->withDescendants($region->muscles()->pluck('muscle_groups.id')->all());
    }

    private function lookup(string $name, string $class): array
    {
        return $this->cache->remember($name, [], fn () => LookupResource::collection(
            $class::active()->orderBy('sort_order')->orderBy('id')->limit(self::MAX_LOOKUP)->get()
        )->resolve(request()));
    }

    /** @return array<int, array<int,int>> muscle_group_id => [exercise ids] for published exercises visible in this tenant. */
    private function publishedExercisesByMuscle(): array
    {
        $rows = DB::table('exercise_muscle')
            ->join('exercises', 'exercises.id', '=', 'exercise_muscle.exercise_id')
            ->where('exercises.status', 'published')
            ->whereNull('exercises.deleted_at')
            ->where(fn (QueryBuilder $q) => $this->visibleRows($q, 'exercises.gym_id'))
            ->get(['exercise_muscle.muscle_group_id', 'exercise_muscle.exercise_id']);

        $map = [];
        foreach ($rows as $row) {
            $map[(int) $row->muscle_group_id][] = (int) $row->exercise_id;
        }

        return $map;
    }

    private function visibleRows(QueryBuilder $q, string $column): void
    {
        $gymId = $this->tenant->id();
        $gymId ? $q->whereNull($column)->orWhere($column, $gymId) : $q->whereNull($column);
    }

    private function expand(array $ids, $children): array
    {
        $all = array_map('intval', $ids);
        $frontier = $all;
        for ($depth = 0; $frontier && $depth < 5; $depth++) {
            $next = [];
            foreach ($frontier as $id) {
                foreach ($children->get($id, []) as $child) {
                    if (! in_array($child->id, $all, true)) {
                        $all[] = $child->id;
                        $next[] = $child->id;
                    }
                }
            }
            $frontier = $next;
        }

        return $all;
    }
}
