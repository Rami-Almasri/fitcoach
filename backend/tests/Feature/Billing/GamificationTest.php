<?php

namespace Tests\Feature\Billing;

use App\Models\Badge;
use App\Models\Challenge;
use App\Models\Level;
use App\Models\PlayerBadge;
use App\Models\PointRule;
use App\Models\PointsTransaction;
use App\Services\Gamification\BadgeEvaluator;
use App\Services\Gamification\LevelService;
use App\Services\Gamification\PointsService;
use Tests\TestCase;

/** Gamification module tests (kept under tests/Feature/Billing so `--filter=Billing` runs them). */
class GamificationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        PointRule::withoutGymScope()->create(['gym_id' => null, 'event_key' => 'workout.completed', 'points' => 10, 'xp' => 100, 'daily_cap' => 2, 'is_active' => true]);
    }

    public function test_points_are_idempotent_per_source_and_respect_daily_cap(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym)->player;
        $svc = app(PointsService::class);

        $this->inGym($gym, function () use ($svc, $player) {
            $this->assertNotNull($svc->award($player, 'workout.completed', 'workout_log', 1));
            $this->assertNull($svc->award($player, 'workout.completed', 'workout_log', 1), 'same source twice');
            $this->assertNotNull($svc->award($player, 'workout.completed', 'workout_log', 2));
            $this->assertNull($svc->award($player, 'workout.completed', 'workout_log', 3), 'daily cap');
        });
        $this->assertSame(['points' => 20, 'xp' => 200], $svc->totals($player->id));
    }

    public function test_gym_rule_overrides_platform_rule(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym)->player;
        PointRule::withoutGymScope()->create(['gym_id' => $gym->id, 'event_key' => 'workout.completed', 'points' => 99, 'xp' => 1, 'is_active' => true]);
        $tx = $this->inGym($gym, fn () => app(PointsService::class)->award($player, 'workout.completed', 'workout_log', 7));
        $this->assertSame(99, $tx->points);
    }

    public function test_level_calculation(): void
    {
        $gym = $this->makeGym();
        foreach ([[1, 0], [2, 500], [3, 1500]] as [$n, $xp]) {
            Level::withoutGymScope()->create(['gym_id' => null, 'number' => $n, 'name' => ['en' => "L{$n}"], 'min_xp' => $xp]);
        }
        $svc = app(LevelService::class);
        $r = $svc->forXp(750, $gym->id);
        $this->assertSame(2, $r['current']['number']);
        $this->assertSame(3, $r['next']['number']);
        $this->assertSame(25, $r['progress']['percent']);
        $this->assertNull($svc->forXp(2000, $gym->id)['next']);
    }

    public function test_badge_evaluator_awards_once(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym)->player;
        Badge::withoutGymScope()->create([
            'gym_id' => null, 'slug' => 'ten-points', 'name' => ['en' => 'Ten'], 'tier' => 'bronze',
            'criteria' => ['metric' => 'points_total', 'operator' => 'gte', 'value' => 10, 'period' => 'all_time'], 'is_active' => true,
        ]);
        // Awarding points queues (sync in tests) the badge evaluation.
        $this->inGym($gym, fn () => app(PointsService::class)->award($player, 'workout.completed', 'workout_log', 1));
        $this->assertSame(1, PlayerBadge::withoutGymScope()->where('player_id', $player->id)->count());
        $again = $this->inGym($gym, fn () => app(BadgeEvaluator::class)->evaluate($player));
        $this->assertCount(0, $again);
        $this->assertSame(1, PlayerBadge::withoutGymScope()->count());
    }

    public function test_player_summary_and_privacy_toggle(): void
    {
        $gym = $this->makeGym();
        $user = $this->playerOf($gym);
        $this->inGym($gym, fn () => app(PointsService::class)->award($user->player, 'workout.completed', 'workout_log', 1));
        $this->actingAsUser($user);

        $this->getJson('/api/v1/player/gamification')->assertOk()
            ->assertJsonPath('data.points', 10)->assertJsonPath('data.xp', 100)
            ->assertJsonPath('data.leaderboard_opt_in', false)
            ->assertJsonStructure(['data' => ['level', 'next_level', 'level_progress', 'badges' => ['earned', 'locked'], 'recent_transactions']]);
        $this->putJson('/api/v1/player/gamification/privacy', ['leaderboard_opt_in' => true])->assertOk();
        $this->getJson('/api/v1/player/gamification')->assertJsonPath('data.leaderboard_opt_in', true);
    }

    public function test_challenge_join_progress_and_leaderboard_opt_out(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $alice = $this->playerOf($gym, $coach);
        $bob = $this->playerOf($gym, $coach);

        $this->actingAsUser($coach);
        $id = $this->postJson('/api/v1/coach/challenges', [
            'name' => 'Push-up month', 'metric' => 'custom', 'target_value' => 100,
            'starts_at' => now()->subDay()->toIso8601String(), 'ends_at' => now()->addDays(10)->toIso8601String(),
            'points_reward' => 40, 'status' => 'active',
        ])->assertCreated()->json('data.id');

        foreach ([$alice, $bob] as $u) {
            $this->actingAsUser($u);
            $this->postJson("/api/v1/player/challenges/{$id}/join")->assertOk()->assertJsonPath('data.my_participation.progress', 0);
        }
        $this->postJson("/api/v1/player/challenges/{$id}/join")->assertStatus(422);

        $this->actingAsUser($coach);
        $this->postJson("/api/v1/coach/challenges/{$id}/progress", ['player_id' => $alice->player->id, 'progress' => 100])->assertOk()->assertJsonPath('data.rank', 1);
        $this->postJson("/api/v1/coach/challenges/{$id}/progress", ['player_id' => $bob->player->id, 'progress' => 30])->assertOk();

        // Opt-in alice only; bob keeps the default (off) → hidden.
        $this->actingAsUser($alice);
        $this->putJson('/api/v1/player/gamification/privacy', ['leaderboard_opt_in' => true])->assertOk();
        $board = $this->getJson("/api/v1/leaderboards?metric=challenge:{$id}")->assertOk();
        $this->assertCount(1, $board->json('data.entries'));
        $this->assertSame($alice->player->id, $board->json('data.entries.0.player_id'));
        $this->assertStringEndsWith('.', $board->json('data.entries.0.display_name'));

        $this->actingAsUser($coach);
        $this->postJson("/api/v1/coach/challenges/{$id}/finalize")->assertOk()->assertJsonPath('data.status', 'completed');
        $this->assertSame(40, (int) PointsTransaction::withoutGymScope()->where('player_id', $alice->player->id)->where('event_key', 'challenge.completed')->sum('points'));
        $this->assertSame(0, PointsTransaction::withoutGymScope()->where('player_id', $bob->player->id)->count());
    }

    public function test_invite_only_challenge_and_coach_scope(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $mine = $this->playerOf($gym, $coach);
        $stranger = $this->playerOf($gym);
        $c = $this->inGym($gym, fn () => Challenge::create([
            'name' => ['en' => 'Invite'], 'metric' => 'workouts_completed', 'target_value' => 5, 'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(5), 'visibility' => 'invite', 'status' => 'active', 'created_by' => $coach->id,
        ]));

        $this->actingAsUser($coach);
        $this->postJson("/api/v1/coach/challenges/{$c->id}/invite", ['player_ids' => [$stranger->player->id]])->assertStatus(422);
        $this->postJson("/api/v1/coach/challenges/{$c->id}/invite", ['player_ids' => [$mine->player->id]])->assertOk()->assertJsonPath('data.invited', 1);

        $this->actingAsUser($stranger);
        $this->postJson("/api/v1/player/challenges/{$c->id}/join")->assertStatus(404);
        $this->actingAsUser($mine);
        $this->postJson("/api/v1/player/challenges/{$c->id}/join")->assertOk();
    }

    public function test_feature_disabled_returns_403(): void
    {
        $gym = $this->makeGym();
        features()->setForGym($gym->id, ['gamification' => false, 'challenges' => false]);
        $this->actingAsUser($this->playerOf($gym));
        $this->getJson('/api/v1/player/gamification')->assertStatus(403);
        $this->getJson('/api/v1/player/challenges')->assertStatus(403);
        $this->getJson('/api/v1/leaderboards?metric=points')->assertStatus(403);
    }

    public function test_admin_badge_crud_validates_criteria(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));
        $this->postJson('/api/v1/admin/badges', ['slug' => 'x', 'name' => 'X', 'criteria' => ['metric' => 'nonsense', 'value' => 1]])
            ->assertStatus(422)->assertJsonValidationErrors('criteria.metric');
        $this->postJson('/api/v1/admin/badges', ['slug' => 'pr-5', 'name' => 'Five PRs', 'criteria' => ['metric' => 'prs_total', 'value' => 5]])
            ->assertCreated()->assertJsonPath('data.criteria.operator', 'gte');
        $this->getJson('/api/v1/admin/point-rules')->assertOk()->assertJsonPath('meta.total', 1);
    }
}
