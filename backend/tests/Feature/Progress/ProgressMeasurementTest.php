<?php

namespace Tests\Feature\Progress;

use App\Models\Player;
use App\Services\Progress\UnitConverter;
use Tests\Feature\Progress\Concerns\ProgressFixtures;
use Tests\TestCase;

class ProgressMeasurementTest extends TestCase
{
    use ProgressFixtures;

    protected function setUp(): void
    {
        parent::setUp();
        $this->setUpGymWithCoachAndPlayer();
    }

    public function test_player_crud_own_measurements_and_body_weight_syncs_player(): void
    {
        $weight = $this->measurementType('body-weight', 'weight');

        $res = $this->actingAsUser($this->player)->postJson('/api/v1/player/measurements', [
            'measurement_type_id' => $weight->id, 'value' => 80.4, 'measured_at' => now()->toDateString(),
        ])->assertCreated()->assertJsonPath('data.unit', 'kg')->assertJsonPath('data.display_unit', 'kg');
        $id = $res->json('data.id');
        $this->assertEquals(80.4, Player::withoutGymScope()->find($this->player->player->id)->weight_kg);

        $this->putJson("/api/v1/player/measurements/{$id}", ['value' => 79.9])->assertOk()->assertJsonPath('data.value', 79.9);
        $this->assertEquals(79.9, Player::withoutGymScope()->find($this->player->player->id)->weight_kg);

        $this->getJson('/api/v1/player/measurements')->assertOk()->assertJsonPath('meta.total', 1);
        $this->deleteJson("/api/v1/player/measurements/{$id}")->assertOk();
        $this->getJson('/api/v1/player/measurements')->assertJsonPath('meta.total', 0);
    }

    public function test_validation_and_auth(): void
    {
        $this->postJson('/api/v1/player/measurements', [])->assertStatus(401);
        $this->actingAsUser($this->player)->postJson('/api/v1/player/measurements', ['value' => 'x'])
            ->assertStatus(422)->assertJsonStructure(['errors' => ['measurement_type_id', 'value']]);
        // other gym's private type is not usable
        $other = $this->makeGym();
        $foreign = $this->measurementType('foreign', 'length', $other->id);
        $this->postJson('/api/v1/player/measurements', ['measurement_type_id' => $foreign->id, 'value' => 3])->assertStatus(422);
    }

    public function test_unit_conversion_lb_input_and_display(): void
    {
        $weight = $this->measurementType('body-weight', 'weight');
        $waist = $this->measurementType('waist', 'length');
        $this->setGymSetting('units.weight', 'lb');
        $this->setGymSetting('units.height', 'ft_in');

        $res = $this->actingAsUser($this->player)->postJson('/api/v1/player/measurements', [
            'measurement_type_id' => $weight->id, 'value' => 200, 'unit' => 'lb',
        ])->assertCreated();
        $this->assertEqualsWithDelta(90.72, $res->json('data.value'), 0.01);
        $this->assertSame('kg', $res->json('data.unit'));
        $this->assertSame('lb', $res->json('data.display_unit'));
        $this->assertEqualsWithDelta(200.0, $res->json('data.display_value'), 0.1);

        $res = $this->postJson('/api/v1/player/measurements', ['measurement_type_id' => $waist->id, 'value' => 80])->assertCreated();
        $this->assertSame('in', $res->json('data.display_unit'));
        $this->assertEqualsWithDelta(31.5, $res->json('data.display_value'), 0.05);

        $this->postJson('/api/v1/player/measurements', ['measurement_type_id' => $waist->id, 'value' => 80, 'unit' => 'kg'])
            ->assertStatus(422)->assertJsonStructure(['errors' => ['unit']]);

        $this->assertEqualsWithDelta(2.2046, UnitConverter::kgToLb(1), 0.0001);
        $this->assertEqualsWithDelta(2.54, UnitConverter::inToCm(1), 0.0001);
    }

    public function test_summary_and_series(): void
    {
        $weight = $this->measurementType('body-weight', 'weight');
        $waist = $this->measurementType('waist', 'length');
        $this->actingAsUser($this->player);
        foreach ([[90, 21], [88, 14], [87, 7]] as [$v, $daysAgo]) {
            $this->postJson('/api/v1/player/measurements', ['measurement_type_id' => $weight->id, 'value' => $v, 'measured_at' => now()->subDays($daysAgo)->toDateString()])->assertCreated();
        }
        $this->postJson('/api/v1/player/measurements', ['measurement_type_id' => $waist->id, 'value' => 85, 'measured_at' => now()->subDays(3)->toDateString()])->assertCreated();

        $summary = $this->getJson('/api/v1/player/measurements/summary')->assertOk()->json('data');
        $w = collect($summary)->firstWhere('type.slug', 'body-weight');
        $this->assertEquals(87, $w['latest']['value']);
        $this->assertEquals(-1, $w['delta_previous']);
        $this->assertEquals(-3, $w['delta_first']);
        $this->assertNull(collect($summary)->firstWhere('type.slug', 'waist')['delta_previous']);

        $series = $this->getJson('/api/v1/player/measurements/series?'.http_build_query([
            'type_ids' => [$weight->id, $waist->id], 'from' => now()->subDays(15)->toDateString(),
        ]))->assertOk()->json('data');
        $this->assertCount(2, $series);
        $ws = collect($series)->firstWhere('type.id', $weight->id);
        $this->assertSame('kg', $ws['unit']);
        $this->assertCount(2, $ws['points']);
        $this->assertEquals(['date' => now()->subDays(14)->toDateString(), 'value' => 88], $ws['points'][0]);

        // coach views the same data
        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$this->player->player->id}/measurements/summary")
            ->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_coach_access_rules_and_tenant_isolation(): void
    {
        $waist = $this->measurementType('waist', 'length');
        $pid = $this->player->player->id;
        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/players/{$pid}/measurements", ['measurement_type_id' => $waist->id, 'value' => 90])
            ->assertCreated()->assertJsonPath('data.recorded_by.id', $this->coach->id);

        // other coach in same gym → 404
        $otherCoach = $this->makeCoach();
        $this->actingAsUser($otherCoach)->getJson("/api/v1/coach/players/{$pid}/measurements")->assertNotFound();

        // admin with players.view_all can see
        $this->actingAsUser($this->adminOf($this->gym))->getJson("/api/v1/coach/players/{$pid}/measurements")->assertOk()->assertJsonPath('meta.total', 1);

        // other tenant → 404
        $gym2 = $this->makeGym();
        $this->actingAsUser($this->coachOf($gym2))->getJson("/api/v1/coach/players/{$pid}/measurements")->assertNotFound();

        // player cannot use coach portal
        $this->actingAsUser($this->player)->getJson("/api/v1/coach/players/{$pid}/measurements")->assertForbidden();
    }

    public function test_admin_measurement_type_crud_and_reorder(): void
    {
        $admin = $this->adminOf($this->gym);
        $platform = $this->measurementType('chest', 'length');
        $this->actingAsUser($admin);

        $a = $this->postJson('/api/v1/admin/measurement-types', ['name' => ['en' => 'Forearm', 'ar' => 'الساعد'], 'unit_kind' => 'length'])
            ->assertCreated()->assertJsonPath('data.slug', 'forearm')->assertJsonPath('data.default_unit', 'cm')->json('data.id');
        $b = $this->postJson('/api/v1/admin/measurement-types', ['name' => 'Grip', 'unit_kind' => 'count', 'default_unit' => 'kg'])->assertCreated()->json('data.id');

        $this->putJson("/api/v1/admin/measurement-types/{$a}", ['name' => ['en' => 'Left Forearm']])->assertOk()->assertJsonPath('data.name', 'Left Forearm');
        $this->putJson("/api/v1/admin/measurement-types/{$platform->id}", ['name' => 'X'])->assertForbidden();

        $this->postJson('/api/v1/admin/measurement-types/reorder', ['ids' => [$b, $a]])->assertOk();
        $this->getJson('/api/v1/admin/measurement-types?sort=sort_order&filter[gym_id]=0')->assertOk()
            ->assertJsonPath('data.0.id', $b)->assertJsonPath('data.1.id', $a);

        $this->deleteJson("/api/v1/admin/measurement-types/{$a}")->assertOk();
        $this->postJson("/api/v1/admin/measurement-types/{$a}/restore")->assertOk();

        $this->actingAsUser($this->coach)->getJson('/api/v1/admin/measurement-types')->assertForbidden();
    }
}
