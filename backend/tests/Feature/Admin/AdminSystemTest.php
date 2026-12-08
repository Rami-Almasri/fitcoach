<?php

namespace Tests\Feature\Admin;

use App\Models\AuditLog;
use App\Models\CustomField;
use App\Models\ExperienceLevel;
use App\Models\Setting;
use App\Services\Admin\SystemHealthService;
use Tests\TestCase;

class AdminSystemTest extends TestCase
{
    public function test_settings_read_and_gym_override(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));

        $res = $this->getJson('/api/v1/admin/settings')->assertOk()->assertJsonPath('data.scope', 'gym');
        $workout = collect($res->json('data.groups'))->firstWhere('group', 'workout');
        $this->assertNotNull(collect($workout['settings'])->firstWhere('key', 'workout.default_rest_seconds'));

        $this->putJson('/api/v1/admin/settings', ['values' => ['workout.default_rest_seconds' => 5000]])->assertStatus(422)
            ->assertJsonValidationErrors(['workout.default_rest_seconds']);
        $this->putJson('/api/v1/admin/settings', ['values' => ['unknown.key' => 1]])->assertStatus(422);
        $this->putJson('/api/v1/admin/settings', ['values' => ['general.default_coach_role' => 'Nope']])->assertStatus(422);

        $this->putJson('/api/v1/admin/settings', ['values' => ['workout.default_rest_seconds' => 120, 'units.weight' => 'lb']])->assertOk();
        $this->assertSame(120, settings()->get('workout.default_rest_seconds', null, $gym->id));
        $this->assertTrue(Setting::where('gym_id', $gym->id)->where('key', 'units.weight')->exists());
        $this->assertTrue(AuditLog::where('action', 'settings.updated')->where('gym_id', $gym->id)->exists());

        $this->postJson('/api/v1/admin/settings/reset', ['keys' => ['units.weight']])->assertOk();
        $this->assertSame('kg', settings()->get('units.weight', null, $gym->id));
    }

    public function test_super_admin_edits_platform_defaults_and_coach_forbidden(): void
    {
        $this->actingAsUser($this->superAdmin());
        $this->putJson('/api/v1/admin/settings', ['values' => ['workout.default_rest_seconds' => 75]])->assertOk()
            ->assertJsonPath('data.scope', 'platform');
        $this->assertTrue(Setting::whereNull('gym_id')->where('key', 'workout.default_rest_seconds')->exists());

        $gym = $this->makeGym();
        $this->actingAsUser($this->coachOf($gym));
        $this->getJson('/api/v1/admin/settings')->assertStatus(403);
    }

    public function test_custom_fields_crud_reorder_and_validation(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));

        $this->postJson('/api/v1/admin/custom-fields', ['entity_type' => 'player', 'key' => 'equip', 'label' => 'Equipment', 'type' => 'select'])
            ->assertStatus(422)->assertJsonValidationErrors(['options']);
        $this->postJson('/api/v1/admin/custom-fields', ['entity_type' => 'robot', 'key' => 'Bad Key', 'label' => '', 'type' => 'blob'])
            ->assertStatus(422)->assertJsonValidationErrors(['entity_type', 'key', 'label', 'type']);

        $a = $this->postJson('/api/v1/admin/custom-fields', [
            'entity_type' => 'player', 'key' => 'equip', 'label' => ['en' => 'Equipment', 'ar' => 'المعدات'], 'type' => 'multiselect',
            'options' => ['dumbbells', ['value' => 'bands', 'label' => ['en' => 'Bands']]],
        ])->assertCreated()->assertJsonPath('data.options.1.value', 'bands')->json('data.id');
        $this->postJson('/api/v1/admin/custom-fields', ['entity_type' => 'player', 'key' => 'equip', 'label' => 'Dup', 'type' => 'text'])
            ->assertStatus(422)->assertJsonValidationErrors(['key']);
        $b = $this->postJson('/api/v1/admin/custom-fields', ['entity_type' => 'player', 'key' => 'nickname', 'label' => 'Nickname', 'type' => 'text'])
            ->assertCreated()->json('data.id');

        $this->postJson('/api/v1/admin/custom-fields/reorder', ['ids' => [$b, $a]])->assertOk();
        $this->getJson('/api/v1/admin/custom-fields?filter[entity_type]=player')->assertOk()->assertJsonPath('data.0.id', $b);
        $this->putJson("/api/v1/admin/custom-fields/{$a}", ['is_required' => true])->assertOk()->assertJsonPath('data.is_required', true);
        $this->getJson('/api/v1/admin/custom-fields/definitions/player')->assertOk();
        $this->deleteJson("/api/v1/admin/custom-fields/{$b}")->assertOk();

        // Platform field: visible but not editable by gym admins.
        $global = CustomField::withoutGymScope()->create(['gym_id' => null, 'entity_type' => 'coach', 'key' => 'global_f', 'label' => ['en' => 'G'], 'type' => 'text']);
        $this->getJson("/api/v1/admin/custom-fields/{$global->id}")->assertOk()->assertJsonPath('data.is_global', true);
        $this->putJson("/api/v1/admin/custom-fields/{$global->id}", ['is_required' => true])->assertStatus(403);
    }

    public function test_lookups_shared_library_semantics(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $platformLevel = ExperienceLevel::withoutGymScope()->whereNull('gym_id')->first();
        $foreign = ExperienceLevel::withoutGymScope()->create(['gym_id' => $other->id, 'slug' => 'foreign', 'name' => ['en' => 'Foreign']]);
        $this->actingAsUser($this->adminOf($gym));

        $id = $this->postJson('/api/v1/admin/experience-levels', ['name' => ['en' => 'Rookie', 'ar' => 'مستجد'], 'rank' => 0])
            ->assertCreated()->assertJsonPath('data.is_global', false)->assertJsonPath('data.slug', 'rookie')->json('data.id');
        $this->postJson('/api/v1/admin/experience-levels', [])->assertStatus(422);

        $list = $this->getJson('/api/v1/admin/experience-levels?per_page=100')->assertOk();
        $this->assertSame(5, $list->json('meta.total')); // 4 platform + 1 own
        $this->getJson('/api/v1/admin/experience-levels?filter[scope]=gym')->assertOk()->assertJsonPath('meta.total', 1);

        $this->putJson("/api/v1/admin/experience-levels/{$platformLevel->id}", ['rank' => 9])->assertStatus(403);
        $this->deleteJson("/api/v1/admin/experience-levels/{$platformLevel->id}")->assertStatus(403);
        $this->getJson("/api/v1/admin/experience-levels/{$foreign->id}")->assertStatus(404);
        $this->postJson('/api/v1/admin/experience-levels/reorder', ['ids' => [$platformLevel->id]])->assertStatus(403);

        $this->putJson("/api/v1/admin/experience-levels/{$id}", ['name' => 'Novice'])->assertOk()->assertJsonPath('data.name', 'Novice');
        $goal = $this->postJson('/api/v1/admin/training-goals', ['name' => 'Mobility', 'color' => '#00FF00'])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/admin/training-goals/reorder', ['ids' => [$goal]])->assertOk();
        $this->deleteJson("/api/v1/admin/experience-levels/{$id}")->assertOk();

        // Read endpoint for any authenticated tenant user.
        $this->actingAsUser($this->playerOf($gym));
        $this->getJson('/api/v1/lookups?types=experience_levels,training_goals,languages')->assertOk()
            ->assertJsonStructure(['data' => ['experience_levels', 'training_goals', 'languages']]);
    }

    public function test_audit_logs_are_tenant_isolated_and_filterable(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        AuditLog::create(['gym_id' => $gym->id, 'action' => 'player.updated', 'new_values' => ['password' => 'x', 'name' => 'A']]);
        AuditLog::create(['gym_id' => $other->id, 'action' => 'player.updated']);
        $this->actingAsUser($this->adminOf($gym));

        $res = $this->getJson('/api/v1/admin/audit-logs?filter[action]=player.updated')->assertOk();
        $this->assertSame(1, $res->json('meta.total'));
        $this->assertSame('[redacted]', $res->json('data.0.new_values.password'));
        $this->getJson('/api/v1/admin/audit-logs?filter[action]=player.*')->assertOk()->assertJsonPath('meta.total', 1);

        $this->actingAsUser($this->coachOf($gym));
        $this->getJson('/api/v1/admin/audit-logs')->assertStatus(403);

        $this->actingAsUser($this->superAdmin());
        $this->assertGreaterThanOrEqual(2, $this->getJson('/api/v1/admin/audit-logs')->assertOk()->json('meta.total'));
    }

    public function test_system_health_is_platform_only_and_has_no_secrets(): void
    {
        config(['services.stripe.secret' => 'sk_live_supersecret']);
        $this->artisan('fitcoach:heartbeat')->assertSuccessful();
        $this->actingAsUser($this->superAdmin());

        $res = $this->getJson('/api/v1/admin/system/health')->assertOk()
            ->assertJsonStructure(['data' => ['status', 'versions' => ['php', 'laravel'], 'checks' => [
                'database' => ['status', 'latency_ms'], 'queue' => ['failed_jobs', 'recent_failures'], 'cache', 'storage' => ['disks'],
                'scheduler' => ['last_run_at'], 'mail' => ['driver'], 'payments' => ['configured'],
            ]]])
            ->assertJsonPath('data.checks.database.status', 'ok')
            ->assertJsonPath('data.checks.scheduler.status', 'ok');
        $this->assertStringNotContainsString('sk_live_supersecret', $res->getContent());
        $this->assertNotNull(cache()->get(SystemHealthService::HEARTBEAT_KEY));

        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));
        $this->getJson('/api/v1/admin/system/health')->assertStatus(403);
    }

    public function test_dashboard_widgets(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $coach->coach->update(['max_clients' => 1]);
        $this->playerOf($gym, $coach);
        $this->playerOf($gym);
        $this->actingAsUser($this->adminOf($gym));

        $res = $this->getJson('/api/v1/admin/dashboard')->assertOk()
            ->assertJsonPath('data.scope', 'gym')
            ->assertJsonPath('data.widgets.totals.players', 2)
            ->assertJsonPath('data.widgets.totals.coaches', 1)
            ->assertJsonPath('data.widgets.pending_actions.players_without_coach.count', 1)
            ->assertJsonPath('data.widgets.pending_actions.coaches_at_capacity.count', 1)
            ->assertJsonStructure(['data' => ['widgets' => ['players_growth' => ['series'], 'recent_activity', 'alerts']]]);
        $this->assertCount(12, $res->json('data.widgets.players_growth.series'));
        $this->assertArrayNotHasKey('gyms', $res->json('data.widgets.totals'));

        $this->getJson('/api/v1/admin/dashboard?widgets=totals')->assertOk()->assertJsonMissingPath('data.widgets.alerts');

        $this->actingAsUser($this->superAdmin());
        $this->getJson('/api/v1/admin/dashboard')->assertOk()->assertJsonPath('data.scope', 'platform')
            ->assertJsonPath('data.widgets.totals.gyms', 1);

        $this->actingAsUser($this->coachOf($gym));
        $this->getJson('/api/v1/admin/dashboard')->assertStatus(403);
    }
}
