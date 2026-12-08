<?php

namespace Tests\Feature\Training;

use App\Models\Exercise;
use App\Models\Workout;
use App\Models\WorkoutExercise;

class WorkoutBuilderTrainingTest extends TrainingTestCase
{
    public function test_nested_workout_save_creates_groups_exercises_sets_with_labels(): void
    {
        $res = $this->actingAsUser($this->coach)->postJson('/api/v1/coach/workouts', $this->workoutPayload());
        $res->assertCreated()
            ->assertJsonPath('data.name', 'Push Day')
            ->assertJsonPath('data.translations.name.ar', 'يوم الدفع')
            ->assertJsonCount(3, 'data.exercises')
            ->assertJsonPath('data.exercises.0.label', 'A')
            ->assertJsonPath('data.exercises.1.label', 'B1')
            ->assertJsonPath('data.exercises.2.label', 'B2')
            ->assertJsonPath('data.exercises.1.group_key', 'A')
            ->assertJsonPath('data.groups.0.type', 'superset')
            ->assertJsonPath('data.groups.0.label', 'B')
            ->assertJsonCount(3, 'data.exercises.0.sets')
            ->assertJsonPath('data.exercises.0.sets.0.set_type', 'warmup')
            ->assertJsonPath('data.exercises.2.sets.0.duration_seconds', 45);

        $this->assertDatabaseCount('workout_sets', 5);
    }

    public function test_set_fields_are_validated_against_tracking_type(): void
    {
        $payload = $this->workoutPayload();
        $payload['exercises'][2]['sets'][0] = ['duration_seconds' => 45, 'weight_kg' => 20];     // time exercise + weight
        $payload['exercises'][0]['sets'][1]['distance_m'] = 100;                                 // weight_reps + distance
        $payload['exercises'][1]['sets'][0]['min_reps'] = 15;                                    // min > max

        $this->actingAsUser($this->coach)->postJson('/api/v1/coach/workouts', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['exercises.2.sets.0.weight_kg', 'exercises.0.sets.1.distance_m', 'exercises.1.sets.0.min_reps']);
        $this->assertDatabaseCount('workouts', 0);
    }

    public function test_unknown_group_and_other_gym_exercise_are_rejected(): void
    {
        $other = $this->makeGym();
        $foreign = Exercise::factory()->forGym($other->id)->create();
        $payload = $this->workoutPayload();
        $payload['exercises'][1]['group_key'] = 'Z';
        $payload['exercises'][0]['exercise_id'] = $foreign->id;

        $this->actingAsUser($this->coach)->postJson('/api/v1/coach/workouts', $payload)
            ->assertStatus(422)->assertJsonValidationErrors(['exercises.1.group_key', 'exercises.0.exercise_id']);
    }

    public function test_update_diffs_exercises_by_id_and_replaces_sets(): void
    {
        $id = $this->createWorkout();
        $workout = $this->actingAsUser($this->coach)->getJson("/api/v1/coach/workouts/$id")->json('data');
        $benchRowId = $workout['exercises'][0]['id'];

        $payload = $this->workoutPayload(['groups' => [], 'exercises' => [
            ['id' => $benchRowId, 'exercise_id' => $this->bench->id, 'sets' => [['reps' => 5, 'weight_kg' => 100]]],
            ['exercise_id' => $this->squat->id, 'sets' => [['reps' => 5, 'weight_kg' => 120]]],
        ]]);
        $this->actingAsUser($this->coach)->putJson("/api/v1/coach/workouts/$id", $payload)
            ->assertOk()
            ->assertJsonPath('data.exercises.0.id', $benchRowId)
            ->assertJsonPath('data.exercises.0.sets.0.weight_kg', 100)
            ->assertJsonCount(2, 'data.exercises')
            ->assertJsonCount(0, 'data.groups');
        $this->assertSame(2, WorkoutExercise::where('workout_id', $id)->count());
        $this->assertDatabaseCount('workout_sets', 2);
    }

    public function test_template_duplicate_and_convert_create_independent_copies(): void
    {
        $id = $this->createWorkout(['is_template' => true, 'template_category' => 'push']);

        $dup = $this->actingAsUser($this->coach)->postJson("/api/v1/coach/workouts/$id/duplicate")->assertCreated()->json('data');
        $this->assertNotSame($id, $dup['id']);
        $this->assertSame($id, $dup['source_workout_id']);
        $this->assertStringContainsString('(copy)', $dup['name']);
        $this->assertCount(3, $dup['exercises']);
        $this->assertNotEquals(
            Workout::find($id)->exercises()->pluck('id')->all(),
            collect($dup['exercises'])->pluck('id')->all()
        );

        $converted = $this->actingAsUser($this->coach)->postJson("/api/v1/coach/workouts/$id/convert", ['to' => 'workout'])
            ->assertCreated()->json('data');
        $this->assertFalse($converted['is_template']);
        $this->assertTrue(Workout::find($id)->is_template);

        $this->actingAsUser($this->coach)->getJson('/api/v1/coach/workouts?filter[is_template]=1')
            ->assertOk()->assertJsonPath('meta.total', 2);
    }

    public function test_access_rules(): void
    {
        $id = $this->createWorkout();
        $otherCoach = $this->coachOf($this->gym);

        // Other coach of the same gym: not their workout (non-template) → 403.
        $this->actingAsUser($otherCoach)->getJson("/api/v1/coach/workouts/$id")->assertForbidden();
        $this->actingAsUser($otherCoach)->putJson("/api/v1/coach/workouts/$id", $this->workoutPayload())->assertForbidden();

        // Other gym → 404.
        $foreignCoach = $this->coachOf($this->makeGym());
        $this->actingAsUser($foreignCoach)->getJson("/api/v1/coach/workouts/$id")->assertNotFound();

        // Player has no coach portal → 403; guest → 401.
        $this->actingAsUser($this->playerUser)->getJson('/api/v1/coach/workouts')->assertForbidden();
        app('auth')->forgetGuards();
        $this->withHeaders(['Authorization' => ''])->getJson('/api/v1/coach/workouts')->assertUnauthorized();
    }

    public function test_admin_template_mount_forces_templates(): void
    {
        $admin = $this->adminOf($this->gym);
        $res = $this->actingAsUser($admin)->postJson('/api/v1/admin/workout-templates', $this->workoutPayload(['is_template' => false]));
        $res->assertCreated()->assertJsonPath('data.is_template', true);
        $this->createWorkout(); // non-template by coach
        $this->actingAsUser($admin)->getJson('/api/v1/admin/workout-templates')->assertOk()->assertJsonPath('meta.total', 1);
    }
}
