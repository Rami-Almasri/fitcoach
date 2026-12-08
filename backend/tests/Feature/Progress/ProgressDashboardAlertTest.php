<?php

namespace Tests\Feature\Progress;

use App\Models\CheckIn;
use App\Models\CheckInForm;
use App\Models\Player;
use App\Models\PlayerMeasurement;
use Illuminate\Support\Facades\Cache;
use Tests\Feature\Progress\Concerns\ProgressFixtures;
use Tests\TestCase;

class ProgressDashboardAlertTest extends TestCase
{
    use ProgressFixtures;

    protected function setUp(): void
    {
        parent::setUp();
        $this->setUpGymWithCoachAndPlayer();
    }

    public function test_alert_thresholds(): void
    {
        $pid = $this->player->player->id;
        $active = $this->makePlayer($this->coach);
        Player::withoutGymScope()->whereKey($pid)->update(['last_activity_at' => now()->subDays(20)]);
        Player::withoutGymScope()->whereKey($active->player->id)->update(['last_activity_at' => now()->subDay()]);
        $weight = $this->measurementType('body-weight', 'weight');
        foreach ([[80, 8], [83, 1]] as [$v, $d]) { // +3.75% in a week
            PlayerMeasurement::withoutGymScope()->create(['gym_id' => $this->gym->id, 'player_id' => $active->player->id, 'measurement_type_id' => $weight->id,
                'value' => $v, 'unit' => 'kg', 'measured_at' => now()->subDays($d)->toDateString()]);
        }
        $form = CheckInForm::withoutGymScope()->create(['gym_id' => $this->gym->id, 'name' => ['en' => 'F'], 'frequency' => 'weekly']);
        CheckIn::withoutGymScope()->create(['gym_id' => $this->gym->id, 'form_id' => $form->id, 'player_id' => $active->player->id, 'due_at' => now()->subDays(2), 'status' => 'overdue']);

        $res = $this->actingAsUser($this->coach)->getJson('/api/v1/coach/alerts')->assertOk();
        $alerts = collect($res->json('data'));
        $this->assertTrue($alerts->contains(fn ($a) => $a['type'] === 'inactive' && $a['player']['id'] === $pid && $a['severity'] === 'critical'));
        $this->assertFalse($alerts->contains(fn ($a) => $a['type'] === 'inactive' && $a['player']['id'] === $active->player->id));
        $w = $alerts->firstWhere('type', 'weight_change');
        $this->assertSame($active->player->id, $w['player']['id']);
        $this->assertEquals(3.8, $w['data']['percent']);
        $this->assertSame('alerts.weight_change', $w['message_key']);
        $this->assertNotNull($alerts->firstWhere('type', 'overdue_checkins'));
        $this->assertSame(['type', 'severity', 'player', 'message_key', 'data', 'created_at'], array_keys($alerts->first()));
        $this->assertGreaterThanOrEqual(3, $res->json('meta.summary.total'));

        // threshold raised → weight alert disappears (after cache refresh)
        $this->setGymSetting('alerts.weight_change_percent', 5);
        $this->getJson('/api/v1/coach/alerts?refresh=1&filter[type]=weight_change')->assertOk()->assertJsonPath('meta.total', 0);

        // another coach sees none of these players
        Cache::flush();
        $this->actingAsUser($this->makeCoach())->getJson('/api/v1/coach/alerts')->assertOk()->assertJsonPath('meta.total', 0);
    }

    public function test_dashboards_never_fail(): void
    {
        $coach = $this->actingAsUser($this->coach)->getJson('/api/v1/coach/dashboard')->assertOk()->json('data');
        foreach (['players', 'workouts_today', 'missed_this_week', 'pending_check_ins', 'prs_this_week', 'low_compliance_count',
            'recent_messages', 'upcoming_appointments', 'alerts', 'recent_check_ins'] as $k) {
            $this->assertArrayHasKey($k, $coach);
        }
        $this->assertSame(1, $coach['players']['total']);

        $player = $this->actingAsUser($this->player)->getJson('/api/v1/player/dashboard')->assertOk()->json('data');
        foreach (['today_workout', 'habits_today', 'streaks', 'readiness', 'latest_measurements', 'pending_check_ins', 'upcoming_appointments', 'weekly_progress'] as $k) {
            $this->assertArrayHasKey($k, $player);
        }
        $this->assertTrue($player['readiness']['is_estimate']);

        // admin without coach profile, and modules disabled → still 200
        features()->setForGym($this->gym->id, ['habits' => false, 'recovery' => false, 'checkins' => false, 'calendar' => false]);
        $this->actingAsUser($this->adminOf($this->gym))->getJson('/api/v1/coach/dashboard')->assertOk();
        $this->actingAsUser($this->player)->getJson('/api/v1/player/dashboard')->assertOk()->assertJsonPath('data.habits_today', null);
    }

    public function test_tenant_isolation_across_player_endpoints(): void
    {
        $gym2 = $this->makeGym();
        $foreignPlayer = $this->makePlayer(null, $gym2);
        $this->actingAsUser($foreignPlayer);
        $this->getJson('/api/v1/player/measurements')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson('/api/v1/player/check-ins')->assertOk()->assertJsonPath('meta.total', 0);

        $form = CheckInForm::withoutGymScope()->create(['gym_id' => $this->gym->id, 'name' => ['en' => 'F'], 'frequency' => 'weekly']);
        $ci = CheckIn::withoutGymScope()->create(['gym_id' => $this->gym->id, 'form_id' => $form->id, 'player_id' => $this->player->player->id, 'due_at' => now(), 'status' => 'pending']);
        $this->getJson("/api/v1/player/check-ins/{$ci->id}")->assertNotFound();
        $this->actingAsUser($this->makeCoach($gym2))->getJson("/api/v1/coach/check-in-forms/{$form->id}")->assertNotFound();
        $this->getJson("/api/v1/coach/check-ins/{$ci->id}")->assertNotFound();
    }
}
