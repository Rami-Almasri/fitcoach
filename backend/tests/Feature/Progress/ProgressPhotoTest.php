<?php

namespace Tests\Feature\Progress;

use App\Models\Media;
use App\Models\ProgressPhoto;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Feature\Progress\Concerns\ProgressFixtures;
use Tests\TestCase;

class ProgressPhotoTest extends TestCase
{
    use ProgressFixtures;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Storage::fake('public');
        $this->setUpGymWithCoachAndPlayer();
    }

    private function upload(array $extra = []): array
    {
        return $this->actingAsUser($this->player)->post('/api/v1/player/progress-photos', [
            'photo' => UploadedFile::fake()->image('front.jpg', 600, 800),
            'pose' => 'front',
            'taken_on' => now()->subDays(30)->toDateString(),
            'weight_kg' => 85,
        ] + $extra)->assertCreated()->json('data');
    }

    public function test_upload_is_private_with_signed_urls_and_default_visibility(): void
    {
        $this->setGymSetting('privacy.progress_photo_default_visibility', 'private');
        $data = $this->upload();
        $this->assertSame('private', $data['visibility']);
        $this->assertStringContainsString('signature=', $data['url']);
        $this->assertStringContainsString('signature=', $data['thumbnail_url']);
        $this->assertArrayNotHasKey('path', $data);

        $media = Media::find(ProgressPhoto::withoutGymScope()->find($data['id'])->media_id);
        $this->assertTrue($media->is_private);
        Storage::disk('local')->assertExists($media->path);

        // signed URL serves the file; unsigned is rejected
        $this->get($data['url'])->assertOk();
        $unsigned = strtok($data['url'], '?');
        $this->getJson($unsigned)->assertForbidden();
    }

    public function test_rejects_non_images(): void
    {
        $this->actingAsUser($this->player)->post('/api/v1/player/progress-photos', [
            'photo' => UploadedFile::fake()->create('doc.pdf', 20, 'application/pdf'),
        ])->assertStatus(422)->assertJsonStructure(['errors' => ['photo']]);
    }

    public function test_coach_visibility_rules(): void
    {
        $private = $this->upload(['visibility' => 'private']);
        $shared = $this->upload(['visibility' => 'coach']);
        $pid = $this->player->player->id;

        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$pid}/progress-photos")
            ->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $shared['id']);
        $this->getJson("/api/v1/coach/players/{$pid}/progress-photos/{$private['id']}")->assertForbidden();
        $this->getJson("/api/v1/coach/players/{$pid}/progress-photos/{$shared['id']}")->assertOk();

        // player flips visibility → coach can now see it
        $this->actingAsUser($this->player)->patchJson("/api/v1/player/progress-photos/{$private['id']}", ['visibility' => 'coach'])
            ->assertOk()->assertJsonPath('data.visibility', 'coach');
        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$pid}/progress-photos/{$private['id']}")->assertOk();

        // other coach of the same gym → 404; other tenant → 404
        $this->actingAsUser($this->makeCoach())->getJson("/api/v1/coach/players/{$pid}/progress-photos/{$shared['id']}")->assertNotFound();
        $this->actingAsUser($this->makeCoach($this->makeGym()))->getJson("/api/v1/coach/players/{$pid}/progress-photos")->assertNotFound();
        // another player cannot read it
        $this->actingAsUser($this->makePlayer())->getJson("/api/v1/player/progress-photos/{$shared['id']}")->assertNotFound();
    }

    public function test_compare_and_delete_removes_file(): void
    {
        $before = $this->upload();
        $after = $this->actingAsUser($this->player)->post('/api/v1/player/progress-photos', [
            'photo' => UploadedFile::fake()->image('front2.jpg', 600, 800), 'pose' => 'front',
            'taken_on' => now()->toDateString(), 'weight_kg' => 81.5,
        ])->assertCreated()->json('data');

        $this->getJson("/api/v1/player/progress-photos/compare?before_id={$before['id']}&after_id={$after['id']}")
            ->assertOk()->assertJsonPath('data.weight_delta_kg', -3.5)->assertJsonPath('data.days_between', 30);
        $this->getJson('/api/v1/player/progress-photos/compare?pose=front')
            ->assertOk()->assertJsonPath('data.before.id', $before['id'])->assertJsonPath('data.after.id', $after['id']);

        $media = Media::find(ProgressPhoto::withoutGymScope()->find($after['id'])->media_id);
        $this->deleteJson("/api/v1/player/progress-photos/{$after['id']}")->assertOk();
        Storage::disk('local')->assertMissing($media->path);
        $this->assertNull(Media::withTrashed()->find($media->id));
    }
}
