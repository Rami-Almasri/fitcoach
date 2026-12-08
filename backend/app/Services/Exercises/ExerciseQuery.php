<?php

namespace App\Services\Exercises;

use App\Models\Exercise;
use App\Models\MuscleGroup;
use App\Support\Listing\ListQuery;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Exercise listing with library filters. Each filter can be passed as ?filter[x]=… or top-level ?x=…
 *   search, muscle_id (+ muscle_role), muscle (slug), equipment_id / equipment_ids (any of),
 *   available_equipment (only exercises whose required equipment ⊆ list), category_id, movement_pattern_id,
 *   difficulty, tracking_type, mechanic, laterality, force, status (managers only), is_global, gym_id (platform mode)
 * Sorts: name, created_at, usage_count, difficulty (prefix "-" for desc).
 */
class ExerciseQuery
{
    public function __construct(private LibrarySupport $support)
    {
    }

    public function paginate(Request $request, bool $manager, bool $public = false, ?array $restrictToMuscles = null, ?string $role = null, bool $adminList = false): LengthAwarePaginator
    {
        $query = Exercise::query()->with(ExerciseService::listRelations());
        $this->apply($query, $request, $manager, $public, $adminList);

        if ($restrictToMuscles !== null) {
            $query->whereHas('muscles', function (Builder $q) use ($restrictToMuscles, $role) {
                $q->whereIn('muscle_groups.id', $restrictToMuscles ?: [0]);
                if ($role) {
                    $q->where('exercise_muscle.role', $role);
                }
            });
        }

        return ListQuery::for($query, $request)
            ->sorts([
                'name' => fn (Builder $q, string $dir) => LibrarySupport::orderByTranslation($q, 'name', $dir),
                'created_at', 'usage_count',
                'difficulty' => fn (Builder $q, string $dir) => $q->orderByRaw("FIELD(exercises.difficulty, 'beginner', 'intermediate', 'advanced') {$dir}"),
            ], default: 'name')
            ->withTrashed($manager && $request->boolean('trashed'))
            ->paginate();
    }

    public function apply(Builder $query, Request $request, bool $manager, bool $public = false, bool $adminList = false): void
    {
        $f = fn (string $key) => $this->param($request, $key);

        if ($manager && ! $public) {
            $this->support->applyPlatformDefault($query, $f('gym_id'));
            if ($status = $f('status')) {
                $query->whereIn('exercises.status', $this->list($status));
            } elseif (! $adminList) {
                // Library browsing (e.g. workout builder) hides archived rows unless explicitly requested.
                $query->where('exercises.status', '!=', 'archived');
            }
        } else {
            $query->where('exercises.status', 'published');
        }

        LibrarySupport::searchJson($query, $f('search'), 'name', ['slug']);

        $muscleIds = $this->list($f('muscle_id'));
        if ($slug = $f('muscle')) {
            $muscleIds = array_merge($muscleIds, MuscleGroup::whereIn('slug', $this->list($slug))->pluck('id')->all());
        }
        if ($muscleIds) {
            $ids = $this->withDescendants(array_map('intval', $muscleIds));
            $role = $f('muscle_role');
            $query->whereHas('muscles', function (Builder $q) use ($ids, $role) {
                $q->whereIn('muscle_groups.id', $ids ?: [0]);
                if ($role && in_array($role, Exercise::MUSCLE_ROLES, true)) {
                    $q->where('exercise_muscle.role', $role);
                }
            });
        }

        $equipment = array_merge($this->list($f('equipment_id')), $this->list($f('equipment_ids')));
        if ($equipment) {
            $query->whereHas('equipment', fn (Builder $q) => $q->whereIn('equipment.id', array_map('intval', $equipment)));
        }
        if ($available = $this->list($f('available_equipment'))) {
            $available = array_map('intval', $available);
            $query->whereDoesntHave('equipment', fn (Builder $q) => $q->where('equipment_exercise.is_optional', false)->whereNotIn('equipment.id', $available));
        }
        if ($categories = $this->list($f('category_id'))) {
            $query->whereHas('categories', fn (Builder $q) => $q->whereIn('exercise_categories.id', array_map('intval', $categories)));
        }

        foreach (['difficulty', 'tracking_type', 'mechanic', 'laterality', 'force', 'movement_pattern_id'] as $column) {
            if ($values = $this->list($f($column))) {
                $query->whereIn('exercises.'.$column, $values);
            }
        }

        $global = $f('is_global');
        if ($global !== null && $global !== '') {
            filter_var($global, FILTER_VALIDATE_BOOLEAN) ? $query->whereNull('exercises.gym_id') : $query->whereNotNull('exercises.gym_id');
        }
    }

    /** Muscle ids plus all their descendants (a "Chest" filter also matches "Upper Chest" exercises). */
    public function withDescendants(array $ids): array
    {
        $all = $ids;
        $frontier = $ids;
        for ($depth = 0; $frontier && $depth < 5; $depth++) {
            $frontier = MuscleGroup::whereIn('parent_id', $frontier)->whereNotIn('id', $all)->pluck('id')->all();
            $all = array_merge($all, $frontier);
        }

        return array_values(array_unique(array_map('intval', $all)));
    }

    private function param(Request $request, string $key): ?string
    {
        $value = $request->query('filter')[$key] ?? $request->query($key);
        if (is_array($value)) {
            $value = implode(',', array_filter($value, fn ($v) => is_scalar($v)));
        }

        return $value === null ? null : (string) $value;
    }

    private function list(?string $value): array
    {
        if ($value === null || $value === '') {
            return [];
        }

        return array_values(array_filter(array_map('trim', explode(',', $value)), fn ($v) => $v !== ''));
    }
}
