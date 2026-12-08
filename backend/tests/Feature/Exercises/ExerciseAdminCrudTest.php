<?php

namespace Tests\Feature\Exercises;

use App\Models\Exercise;
use App\Models\ExerciseRelation;
use Tests\Feature\Exercises\Concerns\BuildsExerciseLibrary;
use Tests\TestCase;

class ExerciseAdminCrudTest extends TestCase
{
    use BuildsExerciseLibrary;

    public function test_gym_admin_creates_gym_exercise_with_pivots_and_translations(): void
    {
        $gym = $this->makeGym();
        $chest = $this->muscle();
        $triceps = $this->muscle();
        $barbell = $this->equipmentItem();
        $strength = $this->category();

        $response = $this->actingAsUser($this->adminOf($gym))->postJson('/api/v1/admin/exercises', [
            'name' => ['en' => 'Floor Press', 'ar' => 'ضغط الأرضية'],
            'description' => 'Pressing from the floor.',
            'tracking_type' => 'weight_reps',
            'difficulty' => 'intermediate',
            'mechanic' => 'compound',
            'status' => 'published',
            'video_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            'muscles' => [['id' => $chest->id, 'role' => 'primary', 'activation' => 90], ['id' => $triceps->id, 'role' => 'secondary', 'activation' => 50]],
            'equipment' => [$barbell->id],
            'category_ids' => [$strength->id],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.slug', 'floor-press')
            ->assertJsonPath('data.name', 'Floor Press')
            ->assertJsonPath('data.is_global', false)
            ->assertJsonPath('data.can_edit', true)
            ->assertJsonPath('data.translations.name.ar', 'ضغط الأرضية')
            ->assertJsonPath('data.primary_muscles.0.id', $chest->id)
            ->assertJsonPath('data.secondary_muscles.0.id', $triceps->id)
            ->assertJsonPath('data.equipment.0.id', $barbell->id)
            ->assertJsonPath('data.video_provider', 'youtube')
            ->assertJsonPath('data.video_embed_url', 'https://www.youtube.com/embed/dQw4w9WgXcQ')
            ->assertJsonPath('data.prescription_fields', ['sets', 'reps', 'weight', 'rpe', 'rir', 'rest_seconds', 'tempo']);

        $this->assertDatabaseHas('exercises', ['slug' => 'floor-press', 'gym_id' => $gym->id]);

        // Same name again → unique slug within the gym
        $this->postJson('/api/v1/admin/exercises', ['name' => 'Floor Press', 'tracking_type' => 'reps'])
            ->assertCreated()->assertJsonPath('data.slug', 'floor-press-2');
    }

    public function test_validation_errors(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym))->postJson('/api/v1/admin/exercises', [
            'tracking_type' => 'juggling',
            'video_url' => 'http://insecure.example.com/video.mp4',
            'difficulty' => 'godlike',
            'name' => ['en' => str_repeat('x', 200)],
        ])->assertStatus(422)->assertJsonValidationErrors(['tracking_type', 'video_url', 'difficulty', 'name']);
    }

    public function test_muscle_from_another_gym_is_rejected(): void
    {
        [$gymA, $gymB] = [$this->makeGym(), $this->makeGym()];
        $foreign = $this->muscle(['gym_id' => $gymB->id]);

        $this->actingAsUser($this->adminOf($gymA))->postJson('/api/v1/admin/exercises', [
            'name' => 'Thing', 'tracking_type' => 'reps',
            'muscles' => [['id' => $foreign->id, 'role' => 'primary']],
        ])->assertStatus(422)->assertJsonValidationErrors(['muscles.0.id']);
    }

    public function test_unauthenticated_is_401_and_coach_and_player_are_403(): void
    {
        $gym = $this->makeGym();
        $this->postJson('/api/v1/admin/exercises', ['name' => 'X', 'tracking_type' => 'reps'])->assertStatus(401);

        $coach = $this->coachOf($gym);
        $this->actingAsUser($coach)->postJson('/api/v1/admin/exercises', ['name' => 'X', 'tracking_type' => 'reps'])->assertStatus(403);
        $this->actingAsUser($this->playerOf($gym, $coach))->getJson('/api/v1/admin/exercises')->assertStatus(403);
        $this->assertSame(0, Exercise::withoutGymScope()->count());
    }

    public function test_super_admin_in_platform_mode_creates_platform_exercise(): void
    {
        $this->actingAsUser($this->superAdmin())->postJson('/api/v1/admin/exercises', [
            'name' => ['en' => 'Platform Lift', 'ar' => 'رفعة'], 'tracking_type' => 'weight_reps',
        ])->assertCreated()->assertJsonPath('data.is_global', true);

        $this->assertDatabaseHas('exercises', ['slug' => 'platform-lift', 'gym_id' => null]);
    }

    public function test_gym_admin_cannot_modify_platform_exercise_but_can_duplicate_it(): void
    {
        $gym = $this->makeGym();
        $muscle = $this->muscle();
        $platform = $this->platformExercise(['slug' => 'bench'], [[$muscle, 'primary', 80]]);
        $admin = $this->adminOf($gym);

        $this->actingAsUser($admin)->putJson("/api/v1/admin/exercises/{$platform->id}", ['name' => 'Hacked'])->assertStatus(403);
        $this->deleteJson("/api/v1/admin/exercises/{$platform->id}")->assertStatus(403);
        $this->postJson("/api/v1/admin/exercises/{$platform->id}/archive")->assertStatus(403);

        $list = $this->getJson('/api/v1/admin/exercises')->assertOk();
        $row = collect($list->json('data'))->firstWhere('id', $platform->id);
        $this->assertTrue($row['is_global']);
        $this->assertFalse($row['can_edit']);

        $copy = $this->postJson("/api/v1/admin/exercises/{$platform->id}/duplicate")->assertCreated()
            ->assertJsonPath('data.is_global', false)
            ->assertJsonPath('data.can_edit', true)
            ->assertJsonPath('data.slug', 'bench')
            ->assertJsonPath('data.primary_muscles.0.id', $muscle->id);

        $copyId = $copy->json('data.id');
        $this->putJson("/api/v1/admin/exercises/{$copyId}", ['name' => ['en' => 'My Bench']])->assertOk()->assertJsonPath('data.name', 'My Bench');
        $this->assertSame($gym->id, Exercise::withoutGymScope()->find($copyId)->gym_id);
    }

    public function test_tenant_isolation_gym_b_exercise_is_invisible_to_gym_a(): void
    {
        [$gymA, $gymB] = [$this->makeGym(), $this->makeGym()];
        $secret = $this->gymExercise($gymB, ['name' => ['en' => 'Gym B Secret']]);
        $mine = $this->gymExercise($gymA, ['name' => ['en' => 'Gym A Own']]);
        $adminA = $this->adminOf($gymA);

        $this->actingAsUser($adminA)->getJson("/api/v1/admin/exercises/{$secret->id}")->assertStatus(404);
        $this->putJson("/api/v1/admin/exercises/{$secret->id}", ['name' => 'x'])->assertStatus(404);
        $this->getJson("/api/v1/exercises/{$secret->id}")->assertStatus(404);
        $this->getJson("/api/v1/exercises/{$secret->slug}")->assertStatus(404);

        $ids = collect($this->getJson('/api/v1/exercises?per_page=100')->json('data'))->pluck('id');
        $this->assertTrue($ids->contains($mine->id));
        $this->assertFalse($ids->contains($secret->id));
    }

    public function test_relations_sync_and_self_reference_rejected(): void
    {
        $gym = $this->makeGym();
        $exercise = $this->gymExercise($gym);
        $alt = $this->platformExercise();
        $admin = $this->adminOf($gym);

        $this->actingAsUser($admin)->putJson("/api/v1/admin/exercises/{$exercise->id}", [
            'relations' => [['related_exercise_id' => $exercise->id, 'type' => 'alternative']],
        ])->assertStatus(422)->assertJsonValidationErrors(['relations.0.related_exercise_id']);

        $this->putJson("/api/v1/admin/exercises/{$exercise->id}/relations", [
            'relations' => [['related_exercise_id' => $alt->id, 'type' => 'alternative', 'reason' => 'equipment_unavailable', 'notes' => ['en' => 'Use when busy', 'ar' => 'عند الازدحام']]],
        ])->assertOk()
            ->assertJsonPath('data.alternatives.0.id', $alt->id)
            ->assertJsonPath('data.alternatives.0.reason', 'equipment_unavailable')
            ->assertJsonPath('data.alternatives.0.notes', 'Use when busy')
            ->assertJsonPath('data.relations.0.type', 'alternative');

        $this->assertSame(1, ExerciseRelation::where('exercise_id', $exercise->id)->count());
    }

    public function test_archive_unarchive_soft_delete_and_restore(): void
    {
        $gym = $this->makeGym();
        $exercise = $this->gymExercise($gym);
        $this->actingAsUser($this->adminOf($gym));

        $this->postJson("/api/v1/admin/exercises/{$exercise->id}/archive")->assertOk()->assertJsonPath('data.status', 'archived');
        $this->postJson("/api/v1/admin/exercises/{$exercise->id}/unarchive")->assertOk()->assertJsonPath('data.status', 'published');

        $this->deleteJson("/api/v1/admin/exercises/{$exercise->id}")->assertOk();
        $this->assertSoftDeleted('exercises', ['id' => $exercise->id]);
        $this->getJson('/api/v1/admin/exercises?trashed=1')->assertOk()->assertJsonPath('data.0.id', $exercise->id);

        $this->postJson("/api/v1/admin/exercises/{$exercise->id}/restore")->assertOk();
        $this->assertNotSoftDeleted('exercises', ['id' => $exercise->id]);
    }

    public function test_admin_list_filters_status_and_is_global(): void
    {
        $gym = $this->makeGym();
        $this->platformExercise();
        $draft = $this->gymExercise($gym, ['status' => 'draft']);
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson('/api/v1/admin/exercises?filter[status]=draft')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $draft->id);
        $this->getJson('/api/v1/admin/exercises?filter[is_global]=0')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/exercises?filter[is_global]=1')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/exercises')->assertOk()->assertJsonPath('meta.total', 2);
    }
}
