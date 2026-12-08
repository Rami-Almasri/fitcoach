<?php

namespace Tests\Feature\Exercises;

use Tests\Feature\Exercises\Concerns\BuildsExerciseLibrary;
use Tests\TestCase;

class ExerciseLibraryReadTest extends TestCase
{
    use BuildsExerciseLibrary;

    public function test_player_sees_only_published_and_admin_sees_drafts(): void
    {
        $gym = $this->makeGym();
        $published = $this->gymExercise($gym);
        $draft = $this->gymExercise($gym, ['status' => 'draft']);
        $coach = $this->coachOf($gym);

        $this->actingAsUser($this->playerOf($gym, $coach));
        $ids = collect($this->getJson('/api/v1/exercises')->assertOk()->json('data'))->pluck('id');
        $this->assertTrue($ids->contains($published->id));
        $this->assertFalse($ids->contains($draft->id));
        $this->getJson("/api/v1/exercises/{$draft->id}")->assertStatus(404);

        $this->actingAsUser($this->adminOf($gym));
        $this->getJson("/api/v1/exercises/{$draft->id}")->assertOk();
    }

    public function test_filters_by_muscle_role_equipment_and_search(): void
    {
        $gym = $this->makeGym();
        $chest = $this->muscle(['slug' => 'chest']);
        $upper = $this->muscle(['slug' => 'upper-chest', 'parent_id' => $chest->id]);
        $triceps = $this->muscle();
        $barbell = $this->equipmentItem();
        $band = $this->equipmentItem();

        $incline = $this->platformExercise(['name' => ['en' => 'Incline Press', 'ar' => 'ضغط مائل']], [[$upper, 'primary', 85]], [$barbell]);
        $pushdown = $this->platformExercise(['name' => ['en' => 'Pushdown']], [[$triceps, 'primary'], [$chest, 'secondary']], [$band]);
        $this->actingAsUser($this->playerOf($gym));

        // Parent muscle matches child-muscle exercises
        $ids = collect($this->getJson("/api/v1/exercises?filter[muscle_id]={$chest->id}")->json('data'))->pluck('id')->sort()->values();
        $this->assertEquals(collect([$incline->id, $pushdown->id])->sort()->values(), $ids);

        $this->getJson("/api/v1/exercises?filter[muscle_id]={$chest->id}&filter[muscle_role]=primary")
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $incline->id);
        $this->getJson("/api/v1/exercises?equipment_id={$band->id}")
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $pushdown->id);
        $this->getJson("/api/v1/exercises?filter[equipment_ids]={$band->id},{$barbell->id}")->assertJsonCount(2, 'data');
        $this->getJson("/api/v1/exercises?filter[available_equipment]={$band->id}")
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $pushdown->id);

        // Search any locale, case-insensitive
        $this->getJson('/api/v1/exercises?search=incline')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $incline->id);
        $this->getJson('/api/v1/exercises?search='.urlencode('مائل'))->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/exercises?sort=name')->assertOk()->assertJsonPath('data.0.id', $incline->id);
    }

    public function test_list_item_and_detail_shape_with_locale(): void
    {
        $gym = $this->makeGym();
        $muscle = $this->muscle(['name' => ['en' => 'Lats', 'ar' => 'الظهرية']]);
        $plank = $this->platformExercise(['slug' => 'plank', 'tracking_type' => 'time', 'name' => ['en' => 'Plank', 'ar' => 'بلانك']], [[$muscle, 'primary', 70]]);
        $this->actingAsUser($this->playerOf($gym));

        $this->getJson('/api/v1/exercises')->assertOk()->assertJsonStructure([
            'success', 'data' => [['id', 'slug', 'name', 'difficulty', 'tracking_type', 'tracks_weight', 'mechanic', 'laterality',
                'force', 'allow_substitution', 'thumbnail_url', 'primary_muscles', 'secondary_muscles', 'equipment', 'categories', 'is_global']],
            'meta' => ['current_page', 'last_page', 'per_page', 'total'],
        ]);

        $this->getJson('/api/v1/exercises/plank', ['Accept-Language' => 'ar'])->assertOk()
            ->assertJsonPath('data.name', 'بلانك')
            ->assertJsonPath('data.primary_muscles.0.name', 'الظهرية')
            ->assertJsonPath('data.prescription_fields', ['sets', 'duration_seconds', 'rpe', 'rest_seconds'])
            ->assertJsonPath('data.tracks_weight', false)
            ->assertJsonPath('data.can_substitute', true)
            ->assertJsonMissingPath('data.translations')
            ->assertJsonStructure(['data' => ['instructions', 'setup_instructions', 'execution_instructions', 'breathing_instructions',
                'common_mistakes', 'safety_notes', 'media', 'alternatives', 'progressions', 'regressions', 'stabilizer_muscles', 'log_fields']]);
        $this->assertSame($plank->id, $this->getJson("/api/v1/exercises/{$plank->id}")->json('data.id'));
    }

    public function test_lookups_and_filters_endpoint(): void
    {
        $gym = $this->makeGym();
        $parent = $this->muscle();
        $this->muscle(['parent_id' => $parent->id]);
        $this->equipmentItem();
        $this->category();
        $this->actingAsUser($this->playerOf($gym));

        $this->getJson('/api/v1/muscles?tree=1')->assertOk()->assertJsonCount(1, 'data')->assertJsonCount(1, 'data.0.children');
        $this->getJson('/api/v1/muscles')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/equipment')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/exercise-categories')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/exercise-filters')->assertOk()
            ->assertJsonStructure(['data' => ['muscles', 'equipment', 'categories', 'movement_patterns', 'difficulties', 'tracking_types', 'mechanics', 'muscle_roles']])
            ->assertJsonMissingPath('data.statuses');
        $this->getJson("/api/v1/muscles/{$parent->slug}")->assertOk()->assertJsonPath('data.id', $parent->id)->assertJsonStructure(['data' => ['children', 'exercises', 'exercise_count']]);
    }

    public function test_personal_key_absent_without_history_service(): void
    {
        $gym = $this->makeGym();
        $exercise = $this->platformExercise();
        $this->actingAsUser($this->playerOf($gym));
        $response = $this->getJson("/api/v1/exercises/{$exercise->id}")->assertOk();
        if (! class_exists('App\\Services\\Training\\ExerciseHistoryService')) {
            $response->assertJsonMissingPath('data.personal');
        } else {
            $this->assertArrayHasKey('personal', $response->json('data'));
        }
    }
}
