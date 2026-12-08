<?php

namespace Tests\Feature\Exercises;

use App\Models\BodyRegion;
use App\Models\Exercise;
use App\Models\ExerciseRelation;
use App\Support\Tenancy\TenantContext;
use Database\Seeders\Modules\M03ExerciseLibrarySeeder;
use Tests\TestCase;

class ExerciseLibrarySeederTest extends TestCase
{


    public function test_seeder_builds_catalogue_idempotently_and_body_map_works(): void
    {
        $this->seed(M03ExerciseLibrarySeeder::class);
        $this->seed(M03ExerciseLibrarySeeder::class); // second run skips

        app(TenantContext::class)->bypass();
        $this->assertGreaterThanOrEqual(60, Exercise::whereNull('gym_id')->count());
        foreach (['weight_reps', 'reps', 'time', 'distance'] as $type) {
            $this->assertTrue(Exercise::where('tracking_type', $type)->exists(), "missing tracking type {$type}");
        }
        $pushUp = Exercise::where('slug', 'push-up')->firstOrFail();
        $this->assertTrue(ExerciseRelation::where('exercise_id', $pushUp->id)->where('type', 'progression')->exists());
        $this->assertSame(BodyRegion::count(), BodyRegion::distinct()->count('svg_id'));
        app(TenantContext::class)->clear();

        $gym = $this->makeGym();
        $this->actingAsUser($this->playerOf($gym));
        $front = $this->getJson('/api/v1/body-map?view=front')->assertOk();
        $chest = collect($front->json('data.regions'))->firstWhere('svg_id', 'front-chest-left');
        $this->assertNotNull($chest);
        $this->assertGreaterThan(0, $chest['exercise_count']);
        $bench = $this->getJson('/api/v1/exercises/barbell-bench-press', ['Accept-Language' => 'ar'])->assertOk();
        $this->assertGreaterThanOrEqual(2, count($bench->json('data.alternatives')));
        $this->assertContains('dumbbell-bench-press', collect($bench->json('data.alternatives'))->pluck('slug')->all());
        $this->getJson('/api/v1/exercises?per_page=100')->assertOk()->assertJsonPath('meta.total', Exercise::query()->count());
    }
}
