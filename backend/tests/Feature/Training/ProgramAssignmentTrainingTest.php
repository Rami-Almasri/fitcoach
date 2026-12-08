<?php

namespace Tests\Feature\Training;

use App\Events\ProgramAssigned;
use App\Models\Program;
use App\Models\ProgramAssignment;
use App\Models\ScheduledWorkout;
use App\Models\Workout;
use App\Models\WorkoutSet;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

class ProgramAssignmentTrainingTest extends TrainingTestCase
{
    public function test_program_nested_save_copies_workouts_into_program(): void
    {
        $workoutId = $this->createWorkout(['is_template' => true]);
        $programId = $this->createProgram($workoutId, 2, [
            'progression_rules' => [['type' => 'double_progression', 'increase_kg' => 2.5]],
        ]);

        $res = $this->actingAsUser($this->coach)->getJson("/api/v1/coach/programs/$programId")->assertOk();
        $res->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.duration_weeks', 2)
            ->assertJsonCount(2, 'data.phases.0.weeks')
            ->assertJsonPath('data.phases.0.weeks.0.days.1.is_rest_day', true);
        $dayWorkoutId = $res->json('data.phases.0.weeks.0.days.0.workouts.0.workout_id');
        $this->assertNotSame($workoutId, $dayWorkoutId);
        $this->assertSame($programId, Workout::find($dayWorkoutId)->program_id);
        // Same source referenced twice in one save → one shared program copy.
        $this->assertSame(1, Workout::where('program_id', $programId)->count());
    }

    public function test_invalid_progression_rules_are_rejected(): void
    {
        $this->actingAsUser($this->coach)->postJson('/api/v1/coach/programs', [
            'name' => 'Bad', 'progression_rules' => [['type' => 'double_progression'], ['type' => 'nope']],
        ])->assertStatus(422)->assertJsonValidationErrors(['progression_rules.0.increase_kg', 'progression_rules.1.type']);
    }

    public function test_assign_creates_scheduled_workouts_idempotently_and_notifies(): void
    {
        Event::fake([ProgramAssigned::class]);
        $programId = $this->createProgram($this->createWorkout(), 2);
        $start = now()->startOfWeek()->toDateString();

        $res = $this->assign($programId, [$this->playerId()], $start)->assertCreated();
        $res->assertJsonPath('data.0.created', true)->assertJsonPath('data.0.progress.total', 4);
        $assignmentId = $res->json('data.0.id');

        $dates = ScheduledWorkout::where('program_assignment_id', $assignmentId)->orderBy('scheduled_date')
            ->pluck('scheduled_date')->map->toDateString()->all();
        $s = now()->startOfWeek();
        $this->assertSame([
            $s->toDateString(), $s->copy()->addDays(2)->toDateString(), $s->copy()->addDays(7)->toDateString(), $s->copy()->addDays(9)->toDateString(),
        ], $dates);
        $this->assertSame($s->copy()->addDays(13)->toDateString(), ProgramAssignment::find($assignmentId)->end_date->toDateString());

        // Every scheduled row points at its own per-player snapshot.
        $snapshotIds = ScheduledWorkout::where('program_assignment_id', $assignmentId)->pluck('workout_id')->unique();
        $this->assertCount(4, $snapshotIds);
        $this->assertSame(4, Workout::whereIn('id', $snapshotIds)->where('player_id', $this->playerId())->count());

        // Idempotent repeat.
        $this->assign($programId, [$this->playerId()], $start)->assertOk()->assertJsonPath('data.0.created', false);
        $this->assertSame(1, ProgramAssignment::count());
        $this->assertSame(4, ScheduledWorkout::count());

        Event::assertDispatchedTimes(ProgramAssigned::class, 1);
        $this->assertTrue(DB::table('notifications')->where('notifiable_id', $this->playerUser->id)
            ->where('data', 'like', '%program.assigned%')->exists());
    }

    public function test_template_edits_do_not_change_assigned_snapshots(): void
    {
        $workoutId = $this->createWorkout();
        $programId = $this->createProgram($workoutId, 1);
        $this->assign($programId, [$this->playerId()], now()->toDateString())->assertCreated();
        $programWorkoutId = Workout::where('program_id', $programId)->value('id');

        $payload = $this->workoutPayload();
        $payload['exercises'][0]['sets'] = [['reps' => 3, 'weight_kg' => 140]];
        $this->actingAsUser($this->coach)->putJson("/api/v1/coach/workouts/$programWorkoutId", $payload)->assertOk();

        $snapshot = ScheduledWorkout::first()->workout_id;
        $this->assertNull(WorkoutSet::whereHas('workoutExercise', fn ($q) => $q->where('workout_id', $snapshot))->where('weight_kg', 140)->first());
    }

    public function test_coach_cannot_assign_to_other_coach_or_other_gym_players(): void
    {
        $programId = $this->createProgram($this->createWorkout(), 1);
        $otherCoach = $this->coachOf($this->gym);
        $notMine = $this->playerOf($this->gym, $otherCoach);
        $foreign = $this->playerOf($this->makeGym());

        $this->assign($programId, [$notMine->player->id], now()->toDateString())->assertStatus(422)->assertJsonValidationErrors('player_ids');
        $this->assign($programId, [$foreign->player->id], now()->toDateString())->assertStatus(422)->assertJsonValidationErrors('player_ids');
        $this->assertSame(0, ProgramAssignment::withoutGymScope()->count());

        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$notMine->player->id}/training")->assertForbidden();
        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$foreign->player->id}/training")->assertNotFound();
    }

    public function test_unpublished_program_cannot_be_assigned(): void
    {
        $res = $this->actingAsUser($this->coach)->postJson('/api/v1/coach/programs', ['name' => 'Draft only'])->assertCreated();
        $this->assign($res->json('data.id'), [$this->playerId()], now()->toDateString())
            ->assertStatus(422)->assertJsonValidationErrors('program');
    }

    public function test_pause_and_resume_shift_future_dates(): void
    {
        $programId = $this->createProgram($this->createWorkout(), 2);
        $this->travelTo(now()->startOfWeek()->setTime(10, 0));
        $start = now()->toDateString();
        $assignmentId = $this->assign($programId, [$this->playerId()], $start)->json('data.0.id');
        $before = ScheduledWorkout::orderBy('scheduled_date')->pluck('scheduled_date', 'id')->map->toDateString();

        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/assignments/$assignmentId/pause")->assertOk()->assertJsonPath('data.status', 'paused');
        // Paused assignment's workouts disappear from the player's today view.
        $this->actingAsUser($this->playerUser)->getJson('/api/v1/player/today')->assertJsonCount(0, 'data.workouts');

        $this->travel(3)->days();
        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/assignments/$assignmentId/resume")->assertOk()
            ->assertJsonPath('data.status', 'active')->assertJsonPath('data.total_paused_days', 3);

        $after = ScheduledWorkout::orderBy('scheduled_date')->pluck('scheduled_date', 'id')->map->toDateString();
        foreach ($before as $id => $date) {
            $this->assertSame(\Carbon\Carbon::parse($date)->addDays(3)->toDateString(), $after[$id]);
        }
    }

    public function test_cancel_replace_and_reschedule(): void
    {
        $workoutId = $this->createWorkout();
        $p1 = $this->createProgram($workoutId, 1);
        $p2 = $this->createProgram($workoutId, 1);
        $assignmentId = $this->assign($p1, [$this->playerId()], now()->addDay()->toDateString())->json('data.0.id');

        $sw = ScheduledWorkout::where('program_assignment_id', $assignmentId)->first();
        $this->actingAsUser($this->coach)->patchJson("/api/v1/coach/scheduled-workouts/{$sw->id}/reschedule", ['date' => now()->addDays(5)->toDateString()])
            ->assertOk()->assertJsonPath('data.scheduled_date', now()->addDays(5)->toDateString());

        $res = $this->actingAsUser($this->coach)->postJson("/api/v1/coach/assignments/$assignmentId/replace", ['program_id' => $p2])->assertCreated();
        $this->assertSame('replaced', ProgramAssignment::find($assignmentId)->status);
        $this->assertSame(0, ScheduledWorkout::where('program_assignment_id', $assignmentId)->where('status', 'scheduled')->count());
        $newId = $res->json('data.id');

        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/assignments/$newId/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->actingAsUser($this->coach)->getJson("/api/v1/coach/players/{$this->playerId()}/assignments")->assertOk()->assertJsonPath('meta.total', 2);
    }

    public function test_copy_week_with_load_increase(): void
    {
        $programId = $this->createProgram($this->createWorkout(), 1);
        $week1 = Program::find($programId)->weeks()->first();
        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/programs/$programId/weeks/{$week1->id}/copy", [
            'target_week_numbers' => [2, 3], 'load_increase_percent' => 2.5,
        ])->assertOk()->assertJsonPath('data.duration_weeks', 3);

        $weightFor = fn (int $n) => (float) WorkoutSet::whereIn('workout_exercise_id', DB::table('workout_exercises')
            ->whereIn('workout_id', DB::table('program_day_workouts as pdw')->join('program_days as pd', 'pd.id', '=', 'pdw.day_id')
                ->join('program_weeks as pw', 'pw.id', '=', 'pd.week_id')->where('pw.program_id', $programId)->where('pw.week_number', $n)->select('pdw.workout_id'))
            ->where('exercise_id', $this->bench->id)->select('id'))->where('set_type', 'working')->max('weight_kg');
        $this->assertSame(80.0, $weightFor(1));
        $this->assertSame(82.0, $weightFor(2));   // 80 × 1.025 = 82
        $this->assertSame(84.0, $weightFor(3));   // 80 × 1.05 = 84
    }
}
