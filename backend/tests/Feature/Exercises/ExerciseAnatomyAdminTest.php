<?php

namespace Tests\Feature\Exercises;

use App\Models\BodyRegion;
use App\Models\Equipment;
use App\Models\MuscleGroup;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Feature\Exercises\Concerns\BuildsExerciseLibrary;
use Tests\TestCase;

class ExerciseAnatomyAdminTest extends TestCase
{
    use BuildsExerciseLibrary;

    public function test_muscle_group_crud_hierarchy_cycle_and_reorder(): void
    {
        Storage::fake('public');
        $gym = $this->makeGym();
        $platform = $this->muscle();
        $this->actingAsUser($this->adminOf($gym));

        $parent = $this->post('/api/v1/admin/muscle-groups', [
            'name' => ['en' => 'Grip', 'ar' => 'القبضة'], 'region' => 'upper_body', 'color' => '#123456',
            'recovery_hours' => 36, 'image' => UploadedFile::fake()->image('grip.png'),
        ])->assertCreated()->assertJsonPath('data.slug', 'grip')->assertJsonPath('data.can_edit', true);
        $this->assertNotNull($parent->json('data.anatomy_image_url'));
        $parentId = $parent->json('data.id');

        $child = $this->postJson('/api/v1/admin/muscle-groups', ['name' => 'Fingers', 'parent_id' => $parentId])->assertCreated();
        $this->putJson("/api/v1/admin/muscle-groups/{$parentId}", ['parent_id' => $child->json('data.id')])
            ->assertStatus(422)->assertJsonValidationErrors(['parent_id']);
        $this->postJson('/api/v1/admin/muscle-groups', ['name' => 'Bad', 'color' => 'red'])->assertStatus(422);

        $this->putJson("/api/v1/admin/muscle-groups/{$platform->id}", ['name' => 'x'])->assertStatus(403);
        $this->getJson('/api/v1/admin/muscle-groups?per_page=50')->assertOk()->assertJsonPath('meta.total', 3);

        $this->postJson('/api/v1/admin/muscle-groups/reorder', ['ids' => [$child->json('data.id'), $parentId]])->assertOk();
        $this->assertSame(0, MuscleGroup::find($child->json('data.id'))->sort_order);

        $this->deleteJson("/api/v1/admin/muscle-groups/{$parentId}")->assertOk();
        $this->postJson("/api/v1/admin/muscle-groups/{$parentId}/restore")->assertOk();
    }

    public function test_body_region_crud_and_muscle_sync(): void
    {
        $gym = $this->makeGym();
        $muscle = $this->muscle();
        $this->actingAsUser($this->adminOf($gym));

        $region = $this->postJson('/api/v1/admin/body-regions', [
            'name' => 'Custom', 'view' => 'front', 'side' => 'left', 'svg_id' => 'front-custom-left', 'muscle_ids' => [$muscle->id],
        ])->assertCreated()->assertJsonPath('data.svg_id', 'front-custom-left')->assertJsonPath('data.muscles.0.id', $muscle->id);

        $this->postJson('/api/v1/admin/body-regions', ['name' => 'Bad', 'view' => 'top', 'svg_id' => 'Bad Id'])
            ->assertStatus(422)->assertJsonValidationErrors(['view', 'svg_id']);
        $this->putJson("/api/v1/admin/body-regions/{$region->json('data.id')}/muscles", ['muscle_ids' => []])
            ->assertOk()->assertJsonCount(0, 'data.muscles');
        $this->deleteJson("/api/v1/admin/body-regions/{$region->json('data.id')}")->assertOk();
        $this->assertSame(0, BodyRegion::withoutGymScope()->count());
    }

    public function test_equipment_categories_patterns_and_permissions(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));
        $this->postJson('/api/v1/admin/equipment', ['name' => ['en' => 'Sandbag', 'ar' => 'كيس رمل'], 'weight_applicable' => true])
            ->assertCreated()->assertJsonPath('data.weight_applicable', true)->assertJsonPath('data.translations.name.ar', 'كيس رمل');
        $this->postJson('/api/v1/admin/exercise-categories', ['name' => 'Plyometrics', 'icon' => 'bolt', 'color' => '#ff0000'])
            ->assertCreated()->assertJsonPath('data.icon', 'bolt');
        $this->postJson('/api/v1/admin/movement-patterns', ['name' => 'Crawl'])->assertCreated()->assertJsonPath('data.slug', 'crawl');
        $this->postJson('/api/v1/admin/equipment', ['name' => 'Sandbag 2', 'slug' => 'sandbag'])->assertStatus(422);
        $this->assertSame($gym->id, Equipment::withoutGymScope()->where('slug', 'sandbag')->value('gym_id'));

        $this->actingAsUser($this->coachOf($gym))->postJson('/api/v1/admin/equipment', ['name' => 'Nope'])->assertStatus(403);
    }
}
