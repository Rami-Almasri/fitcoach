<?php

namespace Tests\Feature\Exercises;

use App\Models\BodyRegion;
use Tests\Feature\Exercises\Concerns\BuildsExerciseLibrary;
use Tests\TestCase;

class ExercisePublicEndpointsTest extends TestCase
{
    use BuildsExerciseLibrary;

    public function test_public_endpoints_hide_drafts_and_other_gyms_and_strip_private_fields(): void
    {
        $gym = $this->makeGym(['slug' => 'iron-test']);
        $other = $this->makeGym();
        $muscle = $this->muscle(['slug' => 'quads']);
        $platform = $this->platformExercise(['slug' => 'back-squat'], [[$muscle, 'primary', 90]]);
        $draft = $this->platformExercise(['slug' => 'secret-draft', 'status' => 'draft'], [[$muscle, 'primary']]);
        $gymOwn = $this->gymExercise($gym, ['slug' => 'gym-special'], [[$muscle, 'primary']]);
        $foreign = $this->gymExercise($other, ['slug' => 'foreign-move']);
        BodyRegion::factory()->create(['slug' => 'front-quads-left', 'svg_id' => 'front-quads-left'])->muscles()->sync([$muscle->id]);

        // No gym → platform only
        $ids = collect($this->getJson('/api/v1/public/exercises')->assertOk()->json('data'))->pluck('id');
        $this->assertEquals([$platform->id], $ids->all());

        // With gym → platform + that gym, never drafts or other gyms
        $ids = collect($this->getJson('/api/v1/public/exercises?gym=iron-test')->assertOk()->json('data'))->pluck('id');
        $this->assertEqualsCanonicalizing([$platform->id, $gymOwn->id], $ids->all());
        $this->assertFalse($ids->contains($draft->id));
        $this->assertFalse($ids->contains($foreign->id));

        $this->getJson('/api/v1/public/exercises/secret-draft')->assertStatus(404);
        $this->getJson('/api/v1/public/exercises/foreign-move?gym=iron-test')->assertStatus(404);
        $detail = $this->getJson('/api/v1/public/exercises/back-squat')->assertOk()
            ->assertJsonPath('data.slug', 'back-squat')
            ->assertJsonMissingPath('data.status')
            ->assertJsonMissingPath('data.usage_count')
            ->assertJsonMissingPath('data.can_edit')
            ->assertJsonMissingPath('data.gym_id')
            ->assertJsonMissingPath('data.personal');
        $this->assertNotNull($detail->json('data.prescription_fields'));

        $this->getJson('/api/v1/public/exercises?gym=does-not-exist')->assertStatus(404);

        $map = $this->getJson('/api/v1/public/body-map?view=front&gym=iron-test')->assertOk();
        $this->assertSame(2, $map->json('data.regions.0.exercise_count'));
        $this->getJson('/api/v1/public/body-map?view=front')->assertOk()->assertJsonPath('data.regions.0.exercise_count', 1);

        $this->getJson('/api/v1/public/muscles/quads')->assertOk()
            ->assertJsonPath('data.slug', 'quads')
            ->assertJsonPath('data.exercise_count', 1)
            ->assertJsonCount(1, 'data.exercises');
    }
}
