<?php

namespace Tests\Feature\Progress;

use App\Events\HabitLogged;
use App\Models\HabitLog;
use App\Models\RecoveryLog;
use App\Services\Progress\ReadinessService;
use App\Services\Progress\StreakService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Tests\Feature\Progress\Concerns\ProgressFixtures;
use Tests\TestCase;

class ProgressHabitRecoveryTest extends TestCase
{
    use ProgressFixtures;

    protected function setUp(): void
    {
        parent::setUp();
        $this->setUpGymWithCoachAndPlayer();
    }

    private function assignedHabit(array $habit = []): int
    {
        $this->actingAsUser($this->coach);
        $h = $this->postJson('/api/v1/coach/habits', $habit + [
            'name' => ['en' => 'Water', 'ar' => 'ماء'], 'frequency' => 'daily', 'target_value' => 3000, 'unit' => 'ml', 'metric_key' => 'water',
        ])->assertCreated()->json('data');
        $this->postJson("/api/v1/coach/habits/{$h['id']}/assign", [
            'player_ids' => [$this->player->player->id], 'start_date' => now()->subDays(10)->toDateString(),
        ])->assertOk();

        return (int) $this->actingAsUser($this->player)->getJson('/api/v1/player/habits/today')->assertOk()->json('data.0.assignment_id');
    }

    public function test_log_upsert_is_idempotent_and_dispatches_event(): void
    {
        $aid = $this->assignedHabit();
        Event::fake([HabitLogged::class]);

        $this->postJson("/api/v1/player/habits/{$aid}/log", ['value' => 1500])->assertOk()->assertJsonPath('data.completed', false);
        $this->postJson("/api/v1/player/habits/{$aid}/log", ['value' => 3200])->assertOk()->assertJsonPath('data.completed', true);
        $this->postJson("/api/v1/player/habits/{$aid}/log", ['value' => 3200])->assertOk();
        $this->assertSame(1, HabitLog::withoutGymScope()->where('habit_assignment_id', $aid)->count());
        Event::assertDispatchedTimes(HabitLogged::class, 3);

        $today = $this->getJson('/api/v1/player/habits/today')->json('data.0');
        $this->assertTrue($today['completed']);
        $this->assertSame(100, $today['progress_percent']);

        // future date & foreign assignment rejected
        $this->postJson("/api/v1/player/habits/{$aid}/log", ['value' => 1, 'date' => now()->addDays(2)->toDateString()])->assertStatus(422);
        $this->actingAsUser($this->makePlayer())->postJson("/api/v1/player/habits/{$aid}/log", ['value' => 1])->assertNotFound();
    }

    public function test_habit_streaks_and_completion_rate(): void
    {
        $aid = $this->assignedHabit();
        // completed 3 consecutive days ending yesterday, gap 4 days ago, completed 5-6 days ago
        foreach ([1, 2, 3, 5, 6] as $d) {
            $this->postJson("/api/v1/player/habits/{$aid}/log", ['value' => 3000, 'date' => now()->subDays($d)->toDateString()])->assertOk();
        }
        $today = $this->getJson('/api/v1/player/habits/today')->json('data.0');
        $this->assertSame(['current' => 3, 'best' => 3, 'unit' => 'days'], $today['streak']);

        $history = $this->getJson('/api/v1/player/habits/history?from='.now()->subDays(6)->toDateString().'&to='.now()->subDay()->toDateString())->json('data.habits.0');
        $this->assertSame(83, $history['completion_rate']); // 5 / 6 days
        $this->assertCount(5, $history['logs']);

        $this->getJson('/api/v1/player/streaks')->assertOk()
            ->assertJsonPath('data.habit.current', 3)
            ->assertJsonPath('data.login.current', 1);

        // coach per-player view; other coach 404
        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$this->player->player->id}/habits")->assertOk()->assertJsonCount(1, 'data.habits');
        $this->actingAsUser($this->makeCoach())->getJson("/api/v1/coach/players/{$this->player->player->id}/habits")->assertNotFound();
    }

    public function test_specific_days_habit_ignores_unscheduled_days(): void
    {
        $aid = $this->assignedHabit(['name' => 'Yoga', 'frequency' => 'specific_days', 'days' => [now()->subDay()->dayOfWeek], 'target_value' => null, 'metric_key' => null]);
        $this->postJson("/api/v1/player/habits/{$aid}/log", ['completed' => true, 'date' => now()->subDay()->toDateString()])->assertOk();
        $this->postJson("/api/v1/player/habits/{$aid}/log", ['completed' => true, 'date' => now()->subDays(8)->toDateString()])->assertOk();
        $this->assertSame(2, $this->getJson('/api/v1/player/habits/today')->json('data.0.streak.current'));
    }

    public function test_streak_helper(): void
    {
        $today = CarbonImmutable::parse('2026-03-10');
        $r = StreakService::fromPeriods(['2026-03-09', '2026-03-08', '2026-03-05', '2026-03-04', '2026-03-03', '2026-03-02'], $today);
        $this->assertSame(['current' => 2, 'best' => 4], $r);
        $this->assertSame(0, StreakService::fromPeriods(['2026-03-07'], $today)['current']);
    }

    public function test_readiness_calculation_and_endpoints(): void
    {
        $svc = app(ReadinessService::class);
        $this->inGym($this->gym, function () use ($svc) {
            // sleep: hours 8 → 1.0, quality 5 → 1.0 ; soreness 1 → 1 ; fatigue 3 → .5 ; stress 5 → 0
            $log = new RecoveryLog(['sleep_hours' => 8, 'sleep_quality' => 5, 'soreness' => 1, 'fatigue' => 3, 'stress' => 5]);
            // (0.35*1 + 0.25*1 + 0.2*0.5 + 0.2*0) / 1.0 = 0.70
            $r = $svc->score($log);
            $this->assertSame(70, $r['score']);
            $this->assertTrue($r['is_estimate']);
            $this->assertNotEmpty($r['disclaimer']);
            // only sleep provided → weights renormalized
            $this->assertSame(50, $svc->score(new RecoveryLog(['sleep_hours' => 4]))['score']);
            $this->assertNull($svc->score(null)['score']);
        });
        $this->setGymSetting('recovery.readiness_weights', ['sleep' => 1, 'stress' => 1]);
        $this->actingAsUser($this->player)->postJson('/api/v1/player/recovery', ['sleep_hours' => 8, 'sleep_quality' => 5, 'stress' => 5])
            ->assertCreated()->assertJsonPath('data.readiness.score', 50)->assertJsonPath('data.readiness.is_estimate', true);
        // upsert same day
        $this->postJson('/api/v1/player/recovery', ['stress' => 1])->assertOk()->assertJsonPath('data.readiness.score', 100);
        $this->postJson('/api/v1/player/recovery', ['soreness' => 9])->assertStatus(422);
        $this->getJson('/api/v1/player/recovery/trend?days=7')->assertOk()->assertJsonCount(1, 'data.points')->assertJsonPath('data.today.logged', true);

        $this->postJson('/api/v1/player/daily-metrics', ['metric' => 'steps', 'value' => 9000])->assertOk();
        $this->postJson('/api/v1/player/daily-metrics', ['metric' => 'steps', 'value' => 9500])->assertOk();
        $this->getJson('/api/v1/player/daily-metrics?metric=steps')->assertOk()->assertJsonPath('data.series.0.points.0.value', 9500);

        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$this->player->player->id}/recovery")->assertOk()->assertJsonPath('meta.total', 1);
        $this->actingAsUser($this->makeCoach($this->makeGym()))->getJson("/api/v1/coach/players/{$this->player->player->id}/recovery")->assertNotFound();
    }

    public function test_daily_activity_middleware_records_once(): void
    {
        $this->actingAsUser($this->player)->getJson('/api/v1/player/streaks')->assertOk();
        $this->getJson('/api/v1/player/streaks')->assertOk();
        $this->assertSame(1, DB::table('user_daily_activity')->where('user_id', $this->player->id)->count());
    }
}
