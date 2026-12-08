<?php

namespace Tests\Feature\Training;

use App\Events\PersonalRecordCreated;
use App\Events\WorkoutCompleted;
use App\Models\PersonalRecord;
use App\Models\ScheduledWorkout;
use App\Models\WorkoutLog;
use App\Models\WorkoutSetLog;
use App\Services\Training\PersonalRecordService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

class WorkoutExecutionTrainingTest extends TrainingTestCase
{
    public function test_today_and_scheduled_detail_payloads(): void
    {
        $workoutId = $this->createWorkout();
        $scheduledId = $this->assignWorkout($workoutId, now()->toDateString());

        $this->actingAsUser($this->playerUser)->getJson('/api/v1/player/today')->assertOk()
            ->assertJsonPath('data.date', now()->toDateString())
            ->assertJsonPath('data.workouts.0.id', $scheduledId)
            ->assertJsonPath('data.workouts.0.workout.exercise_count', 3)
            ->assertJsonPath('data.workouts.0.target_muscles.0.id', $this->chest->id)
            ->assertJsonPath('data.next_upcoming', null);

        $this->actingAsUser($this->playerUser)->getJson("/api/v1/player/scheduled-workouts/$scheduledId")->assertOk()
            ->assertJsonPath('data.workout_detail.exercises.0.effective_rest_seconds', 120)
            ->assertJsonPath('data.workout_detail.exercises.1.effective_rest_seconds', 90)
            ->assertJsonPath('data.workout_detail.exercises.1.label', 'B1')
            ->assertJsonPath('data.workout_detail.exercises.0.previous_performance', null)
            ->assertJsonPath('data.settings.default_rest_seconds', 90)
            ->assertJsonPath('data.active_log', null);
    }

    public function test_full_flow_detects_prs_and_dispatches_events(): void
    {
        Event::fake([WorkoutCompleted::class, PersonalRecordCreated::class]);
        $workoutId = $this->createWorkout();
        $yesterday = $this->assignWorkout($workoutId, now()->subDay()->toDateString());
        $today = $this->assignWorkout($workoutId, now()->toDateString());

        // Baseline session: no PRs (first performance is a baseline).
        $first = $this->performSession($yesterday, 80, 6, now()->subDay()->toIso8601String());
        $this->assertSame(0, $first['meta']['new_personal_records']);
        $this->assertSame('completed', ScheduledWorkout::find($yesterday)->status);
        // Volume: 2 × (80×6) + 30×10 = 1260 (warmup excluded; plank has no volume)
        $this->assertEquals(1260, $first['data']['total_volume_kg']);
        $this->assertSame(4, $first['data']['total_sets']);

        $second = $this->performSession($today, 85, 6);
        $this->assertGreaterThan(0, $second['meta']['new_personal_records']);
        $types = PersonalRecord::where('exercise_id', $this->bench->id)->pluck('type')->sort()->values()->all();
        $this->assertSame(['estimated_1rm', 'max_volume', 'max_weight'], $types);
        $pr = PersonalRecord::where('type', 'max_weight')->first();
        $this->assertEquals(85, $pr->value);
        $this->assertEquals(80, $pr->previous_value);
        $this->assertTrue(WorkoutSetLog::find($pr->workout_set_log_id)->is_pr);

        Event::assertDispatchedTimes(WorkoutCompleted::class, 2);
        Event::assertDispatched(PersonalRecordCreated::class, fn ($e) => $e->record->type === 'max_weight');

        // Previous performance shows up for the next prescription.
        $next = $this->assignWorkout($workoutId, now()->addDay()->toDateString());
        $this->actingAsUser($this->playerUser)->getJson("/api/v1/player/scheduled-workouts/$next")
            ->assertJsonPath('data.workout_detail.exercises.0.previous_performance.sets.1.weight_kg', 85);
    }

    public function test_real_events_create_notifications_and_completing_twice_is_idempotent(): void
    {
        $workoutId = $this->createWorkout();
        $this->performSession($this->assignWorkout($workoutId, now()->subDay()->toDateString()), 80, 6, now()->subDay()->toIso8601String());
        $result = $this->performSession($this->assignWorkout($workoutId, now()->toDateString()), 90, 6);
        $logId = $result['data']['id'];
        $prCount = PersonalRecord::count();
        $this->assertGreaterThan(0, $prCount);

        $this->assertTrue(DB::table('notifications')->where('notifiable_id', $this->playerUser->id)->where('data', 'like', '%pr.created%')->exists());
        $this->assertSame(2, DB::table('notifications')->where('notifiable_id', $this->coach->id)->where('data', 'like', '%workout.completed%')->count());

        $again = $this->actingAsUser($this->playerUser)->postJson("/api/v1/player/workout-logs/$logId/complete")->assertOk();
        $again->assertJsonPath('meta.newly_completed', false)->assertJsonPath('meta.new_personal_records', 0);
        $this->assertSame($prCount, PersonalRecord::count());
        $this->assertSame(2, DB::table('notifications')->where('notifiable_id', $this->coach->id)->where('data', 'like', '%workout.completed%')->count());
        $this->assertNotNull(\App\Models\Player::find($this->playerId())->last_activity_at);
    }

    public function test_start_and_set_upsert_are_retry_safe(): void
    {
        $scheduledId = $this->assignWorkout($this->createWorkout(), now()->toDateString());
        $first = $this->start($scheduledId, 'key-123456')->assertCreated()->assertJsonPath('meta.created', true);
        $this->start($scheduledId, 'key-123456')->assertOk()->assertJsonPath('data.id', $first->json('data.id'));
        // Different key, same scheduled workout → existing in-progress log.
        $this->start($scheduledId, 'other-key-999')->assertOk()->assertJsonPath('data.id', $first->json('data.id'));

        $logId = $first->json('data.id');
        $exLog = $first->json('data.exercises.0.id');
        $this->logSet($logId, $exLog, 1, ['reps' => 8, 'weight_kg' => 80])->assertCreated();
        $this->logSet($logId, $exLog, 1, ['reps' => 8, 'weight_kg' => 80])->assertOk();
        $this->logSet($logId, $exLog, 1, ['reps' => 7, 'weight_kg' => 82.5])->assertOk()->assertJsonPath('data.weight_kg', 82.5);
        $this->assertSame(1, WorkoutSetLog::count());

        // Log fields validated per tracking type (plank = time).
        $plankLog = $first->json('data.exercises.2.id');
        $this->logSet($logId, $plankLog, 1, ['reps' => 10])->assertStatus(422)->assertJsonValidationErrors('reps');
    }

    public function test_player_cannot_access_another_players_logs(): void
    {
        $scheduledId = $this->assignWorkout($this->createWorkout(), now()->toDateString());
        $logId = $this->start($scheduledId)->json('data.id');
        $other = $this->playerOf($this->gym, $this->coach);

        $this->actingAsUser($other)->getJson("/api/v1/player/workout-logs/$logId")->assertNotFound();
        $this->actingAsUser($other)->postJson("/api/v1/player/workout-logs/$logId/complete")->assertNotFound();
        $this->actingAsUser($other)->getJson("/api/v1/player/scheduled-workouts/$scheduledId")->assertNotFound();
        $this->actingAsUser($other)->getJson('/api/v1/player/workout-logs')->assertOk()->assertJsonPath('meta.total', 0);
        // Coach portal closed to players.
        $this->actingAsUser($other)->getJson("/api/v1/coach/players/{$this->playerId()}/workout-logs")->assertForbidden();
    }

    public function test_substitution_rules(): void
    {
        $unrelated = $this->exercise('weight_reps', [$this->quads->id => 'primary']);
        $alternative = $this->exercise('weight_reps', []);
        DB::table('exercise_relations')->insert(['exercise_id' => $this->bench->id, 'related_exercise_id' => $alternative->id,
            'type' => 'alternative', 'sort_order' => 0, 'created_at' => now(), 'updated_at' => now()]);

        $payload = $this->workoutPayload();
        $payload['exercises'][1]['allow_substitution'] = false;
        $scheduledId = $this->assignWorkout($this->createWorkout($payload), now()->toDateString());
        $log = $this->start($scheduledId)->json('data');
        [$benchLog, $inclineLog] = [$log['exercises'][0]['id'], $log['exercises'][1]['id']];
        $url = fn ($id) => "/api/v1/player/workout-logs/{$log['id']}/exercises/$id/substitute";

        // Setting off and no explicit coach allowance → 422.
        $this->actingAsUser($this->playerUser)->postJson($url($benchLog), ['exercise_id' => $this->incline->id])->assertStatus(422);

        settings()->set('workout.allow_player_substitution', true, $this->gym->id);
        // Unrelated exercise (no shared primary muscle, not alternative) → 422.
        $this->actingAsUser($this->playerUser)->postJson($url($benchLog), ['exercise_id' => $unrelated->id])->assertStatus(422);
        // Prescription override false → 422.
        $this->actingAsUser($this->playerUser)->postJson($url($inclineLog), ['exercise_id' => $this->bench->id])->assertStatus(422);
        // Shares primary muscle → OK; configured alternative → OK.
        $this->actingAsUser($this->playerUser)->postJson($url($benchLog), ['exercise_id' => $this->incline->id])->assertOk()
            ->assertJsonPath('data.exercises.0.exercise_id', $this->incline->id)
            ->assertJsonPath('data.exercises.0.substituted_from_exercise_id', $this->bench->id);
        $this->actingAsUser($this->playerUser)->postJson($url($benchLog), ['exercise_id' => $alternative->id])->assertOk();

        // Not allowed once sets are logged.
        $this->logSet($log['id'], $benchLog, 1, ['reps' => 8, 'weight_kg' => 50])->assertCreated();
        $this->actingAsUser($this->playerUser)->postJson($url($benchLog), ['exercise_id' => $this->incline->id])->assertStatus(422);

        // Exercise-level allow_substitution=false blocks everything.
        $this->bench->forceFill(['allow_substitution' => false])->save();
        $this->assertFalse(app(\App\Services\Training\WorkoutLogService::class)->substitutionAllowed($this->bench->fresh(), true));
    }

    public function test_skip_marks_partial_and_abandon(): void
    {
        $workoutId = $this->createWorkout();
        $scheduledId = $this->assignWorkout($workoutId, now()->toDateString());
        $log = $this->start($scheduledId)->json('data');
        $this->logSet($log['id'], $log['exercises'][0]['id'], 1, ['reps' => 8, 'weight_kg' => 80]);
        $this->actingAsUser($this->playerUser)->postJson("/api/v1/player/workout-logs/{$log['id']}/exercises/{$log['exercises'][2]['id']}/skip")
            ->assertOk()->assertJsonPath('data.exercises.2.skipped', true);
        $this->actingAsUser($this->playerUser)->postJson("/api/v1/player/workout-logs/{$log['id']}/complete")->assertOk();
        $this->assertSame('partial', ScheduledWorkout::find($scheduledId)->status);

        $other = $this->assignWorkout($workoutId, now()->addDay()->toDateString());
        $log2 = $this->start($other)->json('data');
        $this->actingAsUser($this->playerUser)->postJson("/api/v1/player/workout-logs/{$log2['id']}/abandon")->assertOk()->assertJsonPath('data.status', 'abandoned');
        $this->assertSame('scheduled', ScheduledWorkout::find($other)->status);
        $this->logSet($log2['id'], $log2['exercises'][0]['id'], 1, ['reps' => 8, 'weight_kg' => 80])->assertStatus(422);
    }

    public function test_e1rm_formulas(): void
    {
        $this->assertEquals(100.0, PersonalRecordService::estimateOneRepMax(100, 1, 'epley'));
        $this->assertEquals(116.67, PersonalRecordService::estimateOneRepMax(100, 5, 'epley'));   // 100 × (1 + 5/30)
        $this->assertEquals(112.5, PersonalRecordService::estimateOneRepMax(100, 5, 'brzycki'));  // 100 × 36 / 32
        $this->assertNull(PersonalRecordService::estimateOneRepMax(100, 13, 'epley'));
        $this->assertNull(PersonalRecordService::estimateOneRepMax(0, 5, 'epley'));
    }

    public function test_volume_stats_skip_non_weight_exercises(): void
    {
        $workoutId = $this->createWorkout();
        $this->performSession($this->assignWorkout($workoutId, now()->toDateString()), 80, 6);

        $res = $this->actingAsUser($this->playerUser)->getJson('/api/v1/player/stats/volume?period=week&group=exercise')->assertOk();
        $items = collect($res->json('data.items'))->keyBy('exercise.id');
        $this->assertEquals(960, $items[$this->bench->id]['volume_kg']);
        $this->assertNull($items[$this->plank->id]['volume_kg']);
        $this->assertSame(50, $items[$this->plank->id]['duration_seconds']);
        $this->assertFalse($items[$this->plank->id]['tracks_weight']);
        $this->assertEquals(1260, $res->json('data.totals.volume_kg'));

        $muscles = collect($this->actingAsUser($this->playerUser)->getJson('/api/v1/player/stats/volume?period=week&group=muscle')
            ->json('data.items'))->keyBy('muscle.id');
        $this->assertEquals(1260, $muscles[$this->chest->id]['volume_kg']);       // bench + incline, primary
        $this->assertEquals(480, $muscles[$this->triceps->id]['volume_kg']);      // bench secondary × 0.5
        $this->assertEquals(1, $muscles[$this->triceps->id]['sets']);

        $this->actingAsUser($this->playerUser)->getJson('/api/v1/player/recovery/muscles')->assertOk()
            ->assertJsonPath('data.is_estimate', true);
        $this->actingAsUser($this->playerUser)->getJson("/api/v1/player/exercises/{$this->bench->id}/history")->assertOk()
            ->assertJsonPath('data.summary.total_sessions', 1)
            ->assertJsonPath('data.sessions.0.best_set.weight_kg', 80)
            ->assertJsonCount(1, 'data.trend');
    }

    public function test_compliance_and_missed_marking_command(): void
    {
        $workoutId = $this->createWorkout();
        $done = $this->assignWorkout($workoutId, now()->subDays(3)->toDateString());
        $partial = $this->assignWorkout($workoutId, now()->subDays(2)->toDateString());
        $missed = $this->assignWorkout($workoutId, now()->subDay()->toDateString());
        $future = $this->assignWorkout($workoutId, now()->addDay()->toDateString());
        ScheduledWorkout::whereKey($done)->update(['status' => 'completed']);
        ScheduledWorkout::whereKey($partial)->update(['status' => 'partial']);

        $this->artisan('training:mark-missed')->assertSuccessful();
        $this->assertSame('missed', ScheduledWorkout::find($missed)->status);
        $this->assertSame('scheduled', ScheduledWorkout::find($future)->status);

        $from = now()->subDays(6)->toDateString();
        $to = now()->toDateString();
        $res = $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$this->playerId()}/stats/compliance?from=$from&to=$to")->assertOk();
        $res->assertJsonPath('data.assigned', 3)->assertJsonPath('data.completed', 1)->assertJsonPath('data.compliance_percent', 33.3);

        settings()->set('compliance.formula', 'completed_or_partial_over_assigned', $this->gym->id);
        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$this->playerId()}/stats/compliance?from=$from&to=$to")
            ->assertJsonPath('data.compliance_percent', 50);   // (1 + 0.5) / 3

        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/training/compliance?from=$from&to=$to")->assertOk()
            ->assertJsonPath('data.aggregate.assigned', 3);
        $this->actingAsUser($this->playerUser)->getJson('/api/v1/player/stats/training-summary')->assertOk()
            ->assertJsonStructure(['data' => ['workouts_this_week', 'streak_days', 'compliance' => ['week', 'month']]]);
        $this->actingAsUser($this->playerUser)->getJson('/api/v1/player/history')->assertOk()->assertJsonPath('meta.total', 3);
    }

    public function test_progression_suggestion_generated_and_applied(): void
    {
        $payload = $this->workoutPayload(['groups' => [], 'exercises' => [
            ['exercise_id' => $this->bench->id, 'sets' => [
                ['min_reps' => 6, 'max_reps' => 8, 'weight_kg' => 80],
                ['min_reps' => 6, 'max_reps' => 8, 'weight_kg' => 80],
            ]],
        ]]);
        $programId = $this->createProgram($this->createWorkout($payload), 2, [
            'progression_rules' => [['type' => 'rpe_cap', 'max_rpe' => 9.5], ['type' => 'double_progression', 'increase_kg' => 2.5]],
        ]);
        $this->assign($programId, [$this->playerId()], now()->toDateString())->assertCreated();
        $first = ScheduledWorkout::orderBy('scheduled_date')->first();

        $log = $this->start($first->id)->json('data');
        $this->logSet($log['id'], $log['exercises'][0]['id'], 1, ['reps' => 8, 'weight_kg' => 80, 'rpe' => 8]);
        $this->logSet($log['id'], $log['exercises'][0]['id'], 2, ['reps' => 8, 'weight_kg' => 80, 'rpe' => 8.5]);
        $this->actingAsUser($this->playerUser)->postJson("/api/v1/player/workout-logs/{$log['id']}/complete")->assertOk();
        $this->assertSame('completed', $first->fresh()->status);

        $list = $this->actingAsUser($this->coach)->getJson('/api/v1/coach/progression-suggestions')->assertOk();
        $list->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.reason', 'all_sets_hit_max_reps')
            ->assertJsonPath('data.0.suggested_weight_kg', 82.5);
        $suggestionId = $list->json('data.0.id');
        $target = ScheduledWorkout::find($list->json('data.0.scheduled_workout_id'));

        // Not auto-applied.
        $this->assertEquals(80, DB::table('workout_sets')->join('workout_exercises', 'workout_exercises.id', '=', 'workout_sets.workout_exercise_id')
            ->where('workout_exercises.workout_id', $target->workout_id)->max('weight_kg'));

        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/progression-suggestions/$suggestionId/apply")->assertOk()->assertJsonPath('data.status', 'applied');
        $this->assertEquals(82.5, DB::table('workout_sets')->join('workout_exercises', 'workout_exercises.id', '=', 'workout_sets.workout_exercise_id')
            ->where('workout_exercises.workout_id', $target->workout_id)->max('weight_kg'));
        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/progression-suggestions/$suggestionId/dismiss")->assertStatus(422);

        // Disabled setting → no suggestions.
        settings()->set('workout.progression_enabled', false, $this->gym->id);
        $second = ScheduledWorkout::where('status', 'scheduled')->orderBy('scheduled_date')->first();
        $log2 = $this->start($second->id)->json('data');
        $this->logSet($log2['id'], $log2['exercises'][0]['id'], 1, ['reps' => 8, 'weight_kg' => 82.5]);
        $this->logSet($log2['id'], $log2['exercises'][0]['id'], 2, ['reps' => 8, 'weight_kg' => 82.5]);
        $this->actingAsUser($this->playerUser)->postJson("/api/v1/player/workout-logs/{$log2['id']}/complete")->assertOk();
        $this->assertSame(1, \App\Models\ProgressionSuggestion::count());
        $this->assertSame(2, WorkoutLog::where('status', 'completed')->count());
    }
}
