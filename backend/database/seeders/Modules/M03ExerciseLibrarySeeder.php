<?php

namespace Database\Seeders\Modules;

use App\Models\BodyRegion;
use App\Models\Equipment;
use App\Models\Exercise;
use App\Models\ExerciseCategory;
use App\Models\ExerciseRelation;
use App\Models\MovementPattern;
use App\Models\MuscleGroup;
use App\Services\Exercises\ExerciseLibraryCache;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * M03 — platform starter exercise library (gym_id NULL). CATALOGUE data: runs in production too.
 *
 * Insert-only: rows are matched by (gym_id NULL, slug) including soft-deleted ones; existing rows are never
 * overwritten, so admin edits/deletions survive re-runs. When every catalogue row already exists the seeder
 * returns immediately. Data lives in Data/ExerciseLibrary/*.php.
 */
class M03ExerciseLibrarySeeder extends Seeder
{
    private const DATA_DIR = __DIR__.'/Data/ExerciseLibrary';

    /** @var array<string,int> */
    private array $muscles = [];

    /** @var array<string,int> */
    private array $equipment = [];

    /** @var array<string,int> */
    private array $categories = [];

    /** @var array<string,int> */
    private array $patterns = [];

    public function run(): void
    {
        $taxonomy = require self::DATA_DIR.'/taxonomy.php';
        $exercises = array_merge(...array_map(fn ($f) => require $f, glob(self::DATA_DIR.'/exercises_*.php') ?: []));

        if ($this->alreadySeeded($taxonomy, $exercises)) {
            $this->command?->info('M03 exercise library already seeded — skipping.');

            return;
        }

        Model::withoutEvents(function () use ($taxonomy, $exercises) {
            DB::transaction(function () use ($taxonomy, $exercises) {
                $this->seedMuscles($taxonomy['muscles']);
                $this->seedRegions($taxonomy['body_regions']);
                $this->seedLookups($taxonomy);
                $created = $this->seedExercises($exercises);
                $this->seedRelations($exercises, $created);
            });
        });

        app(ExerciseLibraryCache::class)->bump(null);
        $this->command?->info('M03 exercise library seeded ('.count($exercises).' exercises in catalogue).');
    }

    private function alreadySeeded(array $taxonomy, array $exercises): bool
    {
        $count = fn (string $class) => $class::withoutGymScope()->whereNull('gym_id')
            ->when(method_exists($class, 'bootSoftDeletes'), fn ($q) => $q->withTrashed())->count();

        return $count(MuscleGroup::class) >= count($taxonomy['muscles'])
            && BodyRegion::withoutGymScope()->whereNull('gym_id')->count() >= count($taxonomy['body_regions'])
            && $count(Equipment::class) >= count($taxonomy['equipment'])
            && $count(ExerciseCategory::class) >= count($taxonomy['categories'])
            && $count(MovementPattern::class) >= count($taxonomy['movement_patterns'])
            && $count(Exercise::class) >= count($exercises);
    }

    /** Find a platform row by slug (incl. soft-deleted) or create it. Returns [model, wasCreated]. */
    private function firstOrNew(string $class, string $slug, array $attributes): array
    {
        $query = $class::withoutGymScope()->whereNull('gym_id')->where('slug', $slug);
        if (method_exists($class, 'bootSoftDeletes')) {
            $query->withTrashed();
        }
        if ($existing = $query->first()) {
            return [$existing, false];
        }
        $model = new $class;
        $model->gym_id = null;
        $model->slug = $slug;
        foreach ($attributes as $key => $value) {
            $model->{$key} = $value;
        }
        $model->save();

        return [$model, true];
    }

    private function seedMuscles(array $rows): void
    {
        foreach ($rows as $i => [$slug, $parent, $en, $ar, $region, $side, $color, $recovery, $identifier, $descEn, $descAr]) {
            [$muscle] = $this->firstOrNew(MuscleGroup::class, $slug, [
                'parent_id' => $parent ? ($this->muscles[$parent] ?? null) : null,
                'name' => ['en' => $en, 'ar' => $ar],
                'description' => ['en' => $descEn, 'ar' => $descAr],
                'region' => $region,
                'body_side' => $side,
                'color' => $color,
                'recovery_hours' => $recovery,
                'model_identifier' => $identifier,
                'is_active' => true,
                'sort_order' => $i,
            ]);
            $this->muscles[$slug] = $muscle->id;
        }
    }

    private function seedRegions(array $rows): void
    {
        foreach ($rows as $i => [$svgId, $view, $side, $en, $ar, $identifier, $muscleSlugs]) {
            [$region, $created] = $this->firstOrNew(BodyRegion::class, $svgId, [
                'name' => ['en' => $en, 'ar' => $ar],
                'view' => $view,
                'side' => $side,
                'svg_id' => $svgId,
                'model_identifier' => $identifier,
                'is_active' => true,
                'sort_order' => $i,
            ]);
            if ($created) {
                $region->muscles()->sync(array_values(array_filter(array_map(fn ($s) => $this->muscles[$s] ?? null, $muscleSlugs))));
            }
        }
    }

    private function seedLookups(array $taxonomy): void
    {
        foreach ($taxonomy['equipment'] as $i => [$slug, $en, $ar, $weight, $descEn, $descAr]) {
            [$row] = $this->firstOrNew(Equipment::class, $slug, [
                'name' => ['en' => $en, 'ar' => $ar], 'description' => ['en' => $descEn, 'ar' => $descAr],
                'weight_applicable' => $weight, 'is_active' => true, 'sort_order' => $i,
            ]);
            $this->equipment[$slug] = $row->id;
        }
        foreach ($taxonomy['categories'] as $i => [$slug, $en, $ar, $icon, $color, $descEn, $descAr]) {
            [$row] = $this->firstOrNew(ExerciseCategory::class, $slug, [
                'name' => ['en' => $en, 'ar' => $ar], 'description' => ['en' => $descEn, 'ar' => $descAr],
                'icon' => $icon, 'color' => $color, 'is_active' => true, 'sort_order' => $i,
            ]);
            $this->categories[$slug] = $row->id;
        }
        foreach ($taxonomy['movement_patterns'] as $i => [$slug, $en, $ar, $descEn, $descAr]) {
            [$row] = $this->firstOrNew(MovementPattern::class, $slug, [
                'name' => ['en' => $en, 'ar' => $ar], 'description' => ['en' => $descEn, 'ar' => $descAr],
                'is_active' => true, 'sort_order' => $i,
            ]);
            $this->patterns[$slug] = $row->id;
        }
    }

    /** @return array<string,int> slug => id of exercises created in this run */
    private function seedExercises(array $exercises): array
    {
        $created = [];
        foreach ($exercises as $data) {
            [$exercise, $isNew] = $this->firstOrNew(Exercise::class, $data['slug'], [
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                'instructions' => $data['instructions'] ?? null,
                'setup_instructions' => $data['setup'] ?? null,
                'execution_instructions' => $data['execution'] ?? null,
                'breathing_instructions' => $data['breathing'] ?? null,
                'common_mistakes' => $data['mistakes'] ?? null,
                'safety_notes' => $data['safety'] ?? null,
                'seo_title' => $data['name'],
                'seo_description' => $data['description'] ?? null,
                'difficulty' => $data['difficulty'],
                'tracking_type' => $data['tracking_type'],
                'mechanic' => $data['mechanic'] ?? null,
                'laterality' => $data['laterality'] ?? 'bilateral',
                'force' => $data['force'] ?? null,
                'movement_pattern_id' => isset($data['pattern']) ? ($this->patterns[$data['pattern']] ?? null) : null,
                'allow_substitution' => $data['allow_substitution'] ?? true,
                'video_url' => null,
                'status' => 'published',
            ]);
            if (! $isNew) {
                continue;
            }
            $created[$data['slug']] = $exercise->id;

            $muscles = [];
            foreach ($data['muscles'] ?? [] as [$slug, $role, $activation]) {
                if (isset($this->muscles[$slug])) {
                    $muscles[$this->muscles[$slug]] = ['role' => $role, 'activation' => $activation];
                } else {
                    $this->command?->warn("Unknown muscle '{$slug}' on {$data['slug']}");
                }
            }
            $exercise->muscles()->sync($muscles);

            $equipment = [];
            foreach ($data['equipment'] ?? [] as $slug) {
                if (isset($this->equipment[$slug])) {
                    $equipment[$this->equipment[$slug]] = ['is_optional' => false];
                }
            }
            foreach ($data['equipment_optional'] ?? [] as $slug) {
                if (isset($this->equipment[$slug])) {
                    $equipment[$this->equipment[$slug]] = ['is_optional' => true];
                }
            }
            $exercise->equipment()->sync($equipment);
            $exercise->categories()->sync(array_values(array_filter(array_map(fn ($s) => $this->categories[$s] ?? null, $data['categories'] ?? []))));
        }

        return $created;
    }

    private function seedRelations(array $exercises, array $created): void
    {
        if (! $created) {
            return;
        }
        $ids = Exercise::withoutGymScope()->withTrashed()->whereNull('gym_id')->pluck('id', 'slug')->all();
        foreach ($exercises as $data) {
            if (! isset($created[$data['slug']])) {
                continue;
            }
            foreach (array_values($data['relations'] ?? []) as $order => $relation) {
                [$type, $relatedSlug, $reason, $notes] = array_pad($relation, 4, null);
                $relatedId = $ids[$relatedSlug] ?? null;
                if (! $relatedId || $relatedId === $created[$data['slug']]) {
                    $this->command?->warn("Skipping relation {$data['slug']} → {$relatedSlug}");
                    continue;
                }
                ExerciseRelation::firstOrCreate(
                    ['exercise_id' => $created[$data['slug']], 'related_exercise_id' => $relatedId, 'type' => $type],
                    ['reason' => $reason, 'notes' => $notes, 'sort_order' => $order]
                );
            }
        }
    }
}
