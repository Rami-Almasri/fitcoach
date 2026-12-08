<?php

namespace Tests\Feature\Exercises;

use App\Models\BodyRegion;
use Tests\Feature\Exercises\Concerns\BuildsExerciseLibrary;
use Tests\TestCase;

class ExerciseBodyMapTest extends TestCase
{
    use BuildsExerciseLibrary;

    public function test_body_map_structure_counts_and_region_exercises(): void
    {
        $gym = $this->makeGym();
        $chest = $this->muscle(['slug' => 'chest', 'color' => '#E53935']);
        $upper = $this->muscle(['slug' => 'upper-chest', 'parent_id' => $chest->id]);
        $front = BodyRegion::factory()->create(['slug' => 'front-chest-left', 'svg_id' => 'front-chest-left', 'view' => 'front', 'side' => 'left']);
        $front->muscles()->sync([$chest->id]);
        BodyRegion::factory()->create(['slug' => 'back-lats-left', 'svg_id' => 'back-lats-left', 'view' => 'back']);

        $press = $this->platformExercise([], [[$upper, 'primary', 85]]);
        $this->platformExercise(['status' => 'draft'], [[$chest, 'primary']]);
        $fly = $this->gymExercise($gym, [], [[$chest, 'secondary', 40]]);
        $other = $this->makeGym();
        $this->gymExercise($other, [], [[$chest, 'primary']]); // other gym: never counted

        $this->actingAsUser($this->playerOf($gym));
        $response = $this->getJson('/api/v1/body-map?view=front')->assertOk()
            ->assertJsonPath('data.view', 'front')
            ->assertJsonCount(1, 'data.regions')
            ->assertJsonStructure(['data' => ['view', 'views', 'regions' => [['id', 'slug', 'name', 'view', 'side', 'svg_id', 'model_identifier',
                'muscles' => [['id', 'name', 'slug', 'color']], 'muscle_ids', 'exercise_count']]]]);
        $this->assertSame('front-chest-left', $response->json('data.regions.0.svg_id'));
        $this->assertSame(2, $response->json('data.regions.0.exercise_count'));
        $this->assertEqualsCanonicalizing(['front', 'back'], $response->json('data.views'));

        $this->getJson('/api/v1/body-map?view=sideways')->assertStatus(422);

        $list = $this->getJson("/api/v1/body-map/regions/{$front->id}/exercises")->assertOk()->assertJsonPath('meta.total', 2);
        $byId = collect($list->json('data'))->keyBy('id');
        $this->assertSame('primary', $byId[$press->id]['target']['role']);
        $this->assertSame(85, $byId[$press->id]['target']['activation']);
        $this->assertSame('secondary', $byId[$fly->id]['target']['role']);

        $this->getJson('/api/v1/body-map/regions/front-chest-left/exercises?role=primary')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $press->id);
        $this->getJson("/api/v1/muscles/{$chest->id}/exercises?role=secondary")->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $fly->id);
        $this->getJson("/api/v1/muscles/{$chest->id}/exercises?role=bogus")->assertStatus(422);
        $this->getJson('/api/v1/body-regions?view=back')->assertOk()->assertJsonCount(1, 'data');
    }
}
