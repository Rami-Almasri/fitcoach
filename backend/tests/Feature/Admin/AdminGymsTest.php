<?php

namespace Tests\Feature\Admin;

use App\Models\Gym;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminGymsTest extends TestCase
{
    public function test_unauthenticated_gets_401(): void
    {
        $this->getJson('/api/v1/admin/gyms')->assertStatus(401);
    }

    public function test_super_admin_lists_gyms_with_counts_search_filter_and_pagination(): void
    {
        $a = $this->makeGym(['name' => 'Alpha Strength', 'status' => 'active']);
        $this->makeGym(['name' => 'Beta Barbell', 'status' => 'suspended']);
        $this->makeGym(['name' => 'Gamma Gym', 'status' => 'active']);
        $coach = $this->coachOf($a);
        $this->playerOf($a, $coach);

        $this->actingAsUser($this->superAdmin());

        $res = $this->getJson('/api/v1/admin/gyms?per_page=2&sort=name')->assertOk()
            ->assertJsonPath('meta.total', 3)->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('data.0.name', 'Alpha Strength')
            ->assertJsonPath('data.0.coaches_count', 1)
            ->assertJsonPath('data.0.players_count', 1)
            ->assertJsonPath('data.0.active_players_count', 1);
        $this->assertCount(2, $res->json('data'));

        $this->getJson('/api/v1/admin/gyms?search=beta')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/admin/gyms?filter[status]=active')->assertOk()->assertJsonPath('meta.total', 2);
    }

    public function test_super_admin_creates_gym_with_owner(): void
    {
        Notification::fake();
        $this->actingAsUser($this->superAdmin());

        $res = $this->postJson('/api/v1/admin/gyms', [
            'name' => 'New Box',
            'currency' => 'EUR',
            'timezone' => 'Europe/Berlin',
            'country' => 'DE',
            'branding' => ['primary_color' => '#112233'],
            'business_hours' => ['mon' => ['open' => '06:00', 'close' => '22:00'], 'sun' => ['closed' => true]],
            'owner' => ['first_name' => 'Olga', 'last_name' => 'Owner', 'email' => 'olga@newbox.test'],
        ])->assertCreated()
            ->assertJsonPath('data.slug', 'new-box')
            ->assertJsonPath('data.currency', 'EUR')
            ->assertJsonPath('data.branding.primary_color', '#112233');

        $gymId = $res->json('data.id');
        $this->assertTrue(Role::where('gym_id', $gymId)->where('name', 'Gym Owner')->exists());
        $owner = User::where('email', 'olga@newbox.test')->first();
        $this->assertSame($gymId, $owner->gym_id);
    }

    public function test_gym_validation_errors(): void
    {
        $this->actingAsUser($this->superAdmin());

        $this->postJson('/api/v1/admin/gyms', [
            'name' => '',
            'currency' => 'XXX',
            'timezone' => 'Mars/Base',
            'locale' => 'zz',
            'branding' => ['primary_color' => 'red'],
            'business_hours' => ['mon' => ['open' => '22:00', 'close' => '06:00'], 'funday' => ['closed' => true]],
            'social_links' => ['myspace' => 'https://x.test'],
        ])->assertStatus(422)->assertJsonValidationErrors([
            'name', 'currency', 'timezone', 'locale', 'branding.primary_color', 'business_hours', 'social_links',
        ]);

        $this->postJson('/api/v1/admin/gyms', [
            'name' => 'Ok', 'business_hours' => ['mon' => ['open' => '22:00', 'close' => '06:00']],
        ])->assertStatus(422)->assertJsonValidationErrors(['business_hours.mon.close']);
    }

    public function test_gym_owner_cannot_use_platform_gym_endpoints(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson('/api/v1/admin/gyms')->assertStatus(403);
        $this->postJson('/api/v1/admin/gyms', ['name' => 'Hijack'])->assertStatus(403);
        $this->getJson("/api/v1/admin/gyms/{$gym->id}")->assertStatus(403);
        $this->getJson("/api/v1/admin/gyms/{$gym->id}/features")->assertStatus(403);
    }

    public function test_coach_cannot_access_admin_portal(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->coachOf($gym));

        $this->getJson('/api/v1/admin/my-gym')->assertStatus(403);
        $this->getJson('/api/v1/admin/coaches')->assertStatus(403);
    }

    public function test_owner_views_and_updates_own_gym_and_onboarding(): void
    {
        $gym = $this->makeGym(['timezone' => 'UTC']);
        $owner = $this->adminOf($gym);
        $this->actingAsUser($owner);

        $this->getJson('/api/v1/admin/my-gym')->assertOk()->assertJsonPath('data.id', $gym->id)
            ->assertJsonStructure(['data' => ['counts' => ['coaches', 'players', 'active_players'], 'translations' => ['description']]]);

        $this->getJson('/api/v1/admin/my-gym/onboarding')->assertOk()
            ->assertJsonPath('data.total', 7)
            ->assertJsonPath('data.is_complete', false);

        $this->putJson('/api/v1/admin/my-gym', [
            'phone' => '+1555', 'city' => 'Austin', 'country' => 'US', 'timezone' => 'America/Chicago', 'currency' => 'USD',
            'description' => ['en' => 'Best gym', 'ar' => 'أفضل نادي'],
            'branding' => ['primary_color' => '#ABCDEF'],
            'business_hours' => ['mon' => ['open' => '06:00', 'close' => '22:00']],
            'social_links' => ['instagram' => 'https://instagram.com/x'],
        ])->assertOk()
            ->assertJsonPath('data.city', 'Austin')
            ->assertJsonPath('data.translations.description.ar', 'أفضل نادي');

        $steps = collect($this->getJson('/api/v1/admin/my-gym/onboarding')->json('data.steps'))->pluck('completed', 'key');
        $this->assertTrue($steps['info']);
        $this->assertTrue($steps['branding']);
        $this->assertTrue($steps['hours']);
        $this->assertTrue($steps['localization']);
        $this->assertFalse($steps['logo']);

        // Slug / status are platform-managed: silently not accepted.
        $this->putJson('/api/v1/admin/my-gym', ['status' => 'active', 'slug' => 'hacked'])->assertOk();
        $this->assertNotSame('hacked', $gym->fresh()->slug);
    }

    public function test_owner_uploads_logo(): void
    {
        Storage::fake('public');
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));

        $res = $this->post('/api/v1/admin/my-gym/media/logo', ['file' => UploadedFile::fake()->image('logo.png', 64, 64)])
            ->assertOk();
        $this->assertNotNull($res->json('data.logo_url'));
        Storage::disk('public')->assertExists($gym->fresh()->logo_path);

        $this->post('/api/v1/admin/my-gym/media/logo', ['file' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf')])
            ->assertStatus(422);
    }

    public function test_super_admin_suspends_activates_deletes_and_restores_gym(): void
    {
        $gym = $this->makeGym();
        $owner = $this->adminOf($gym);
        $this->actingAsUser($this->superAdmin());

        $this->postJson("/api/v1/admin/gyms/{$gym->id}/suspend", [])->assertStatus(422);
        $this->postJson("/api/v1/admin/gyms/{$gym->id}/suspend", ['reason' => 'Unpaid'])->assertOk()
            ->assertJsonPath('data.status', 'suspended')->assertJsonPath('data.suspension_reason', 'Unpaid');

        $this->actingAsUser($owner)->getJson('/api/v1/admin/my-gym')->assertStatus(403);

        $this->actingAsUser($this->superAdmin());
        $this->postJson("/api/v1/admin/gyms/{$gym->id}/activate")->assertOk()->assertJsonPath('data.status', 'active');
        $this->deleteJson("/api/v1/admin/gyms/{$gym->id}")->assertOk();
        $this->assertSoftDeleted('gyms', ['id' => $gym->id]);
        $this->getJson('/api/v1/admin/gyms?trashed=1')->assertOk()->assertJsonPath('meta.total', 1);
        $this->postJson("/api/v1/admin/gyms/{$gym->id}/restore")->assertOk();
        $this->assertNull(Gym::find($gym->id)->deleted_at);
    }

    public function test_per_gym_feature_toggles(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->superAdmin());

        $this->putJson("/api/v1/admin/gyms/{$gym->id}/features", ['features' => ['nutrition' => false, 'classes' => true]])
            ->assertOk();
        $features = collect($this->getJson("/api/v1/admin/gyms/{$gym->id}/features")->assertOk()->json('data'))->keyBy('key');
        $this->assertFalse($features['nutrition']['enabled']);
        $this->assertFalse($features['nutrition']['override']);
        $this->assertTrue($features['classes']['enabled']);
        $this->assertTrue(features()->enabled('classes', $gym->id));

        $this->putJson("/api/v1/admin/gyms/{$gym->id}/features", ['features' => ['nope' => true]])->assertStatus(422);
    }

    public function test_platform_feature_catalogue_update(): void
    {
        $this->actingAsUser($this->superAdmin());
        $feature = \App\Models\Feature::where('key', 'ai')->first();

        $this->getJson('/api/v1/admin/features')->assertOk();
        $this->putJson("/api/v1/admin/features/{$feature->id}", ['default_enabled' => true])->assertOk()
            ->assertJsonPath('data.default_enabled', true);
    }
}
