<?php

namespace Tests\Feature\Exercises;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Feature\Exercises\Concerns\BuildsExerciseLibrary;
use Tests\TestCase;

class ExerciseMediaAndCacheTest extends TestCase
{
    use BuildsExerciseLibrary;

    public function test_media_upload_external_url_and_mime_rejection(): void
    {
        Storage::fake('public');
        $gym = $this->makeGym();
        $exercise = $this->gymExercise($gym);
        $base = "/api/v1/admin/exercises/{$exercise->id}/media";
        $admin = $this->adminOf($gym);
        $player = $this->playerOf($gym);
        $this->actingAsUser($admin);

        $this->post($base, ['type' => 'image', 'file' => UploadedFile::fake()->create('shell.php', 5, 'application/x-php')])
            ->assertStatus(422)->assertJsonValidationErrors(['file']);
        $this->post($base, ['type' => 'video', 'file' => UploadedFile::fake()->image('pic.png')])
            ->assertStatus(422)->assertJsonValidationErrors(['file']);
        $this->postJson($base, ['type' => 'video', 'external_url' => 'ftp://example.com/x.mp4'])->assertStatus(422);

        $image = $this->post($base, ['type' => 'image', 'file' => UploadedFile::fake()->image('setup.png', 400, 300), 'caption' => ['en' => 'Setup', 'ar' => 'الإعداد'], 'is_primary' => 1])
            ->assertCreated()->assertJsonPath('data.provider', 'upload')->assertJsonPath('data.caption', 'Setup');
        $this->assertNotNull($image->json('data.url'));

        $video = $this->postJson($base, ['type' => 'video', 'external_url' => 'https://vimeo.com/76979871', 'is_primary' => true])
            ->assertCreated()->assertJsonPath('data.provider', 'vimeo')->assertJsonPath('data.embed_url', 'https://player.vimeo.com/video/76979871');

        // only one primary
        $list = $this->getJson($base)->assertOk()->json('data');
        $this->assertSame(1, collect($list)->where('is_primary', true)->count());

        $this->putJson("{$base}/{$video->json('data.id')}", ['status' => 'inactive'])->assertOk()->assertJsonPath('data.status', 'inactive');
        // managers see all media; players only active media
        $this->getJson("/api/v1/exercises/{$exercise->id}")->assertOk()->assertJsonCount(2, 'data.media');
        $this->actingAsUser($player)->getJson("/api/v1/exercises/{$exercise->id}")->assertOk()->assertJsonCount(1, 'data.media');
        $this->actingAsUser($admin);

        $this->deleteJson("{$base}/{$image->json('data.id')}")->assertOk();
        $this->assertSame(0, \App\Models\Media::count());
    }

    public function test_gym_admin_cannot_add_media_to_platform_exercise(): void
    {
        $gym = $this->makeGym();
        $platform = $this->platformExercise();
        $this->actingAsUser($this->adminOf($gym))
            ->postJson("/api/v1/admin/exercises/{$platform->id}/media", ['type' => 'video', 'external_url' => 'https://youtu.be/dQw4w9WgXcQ'])
            ->assertStatus(403);
    }

    public function test_cached_lookups_are_invalidated_after_admin_update(): void
    {
        $gym = $this->makeGym();
        $muscle = $this->muscle(['gym_id' => $gym->id, 'name' => ['en' => 'Old Name']]);
        $equipment = $this->equipmentItem(['gym_id' => $gym->id, 'name' => ['en' => 'Old Gear']]);
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson('/api/v1/muscles')->assertJsonPath('data.0.name', 'Old Name');
        $this->getJson('/api/v1/equipment')->assertJsonPath('data.0.name', 'Old Gear');
        $this->getJson('/api/v1/body-map')->assertOk();

        $this->putJson("/api/v1/admin/muscle-groups/{$muscle->id}", ['name' => ['en' => 'New Name']])->assertOk();
        $this->putJson("/api/v1/admin/equipment/{$equipment->id}", ['name' => 'New Gear'])->assertOk();

        $this->getJson('/api/v1/muscles')->assertJsonPath('data.0.name', 'New Name');
        $this->getJson('/api/v1/equipment')->assertJsonPath('data.0.name', 'New Gear');

        // Exercise writes invalidate body map counts (pivot sync)
        $region = \App\Models\BodyRegion::factory()->create(['gym_id' => $gym->id]);
        $region->muscles()->sync([$muscle->id]);
        app(\App\Services\Exercises\ExerciseLibraryCache::class)->bump($gym->id);
        $this->getJson('/api/v1/body-map?view=front')->assertJsonPath('data.regions.0.exercise_count', 0);
        $this->postJson('/api/v1/admin/exercises', [
            'name' => 'Test Move', 'tracking_type' => 'reps', 'status' => 'published',
            'muscles' => [['id' => $muscle->id, 'role' => 'primary']],
        ])->assertCreated();
        $this->getJson('/api/v1/body-map?view=front')->assertJsonPath('data.regions.0.exercise_count', 1);
    }
}
