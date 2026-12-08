<?php

namespace Tests\Feature\Training;

use App\Models\Exercise;
use App\Models\Gym;
use App\Models\MuscleGroup;
use App\Models\User;
use Database\Seeders\Modules\M04TrainingSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

abstract class TrainingTestCase extends TestCase
{
    protected Gym $gym;

    protected User $coach;

    protected User $playerUser;

    protected Exercise $bench;

    protected Exercise $incline;

    protected Exercise $squat;

    protected Exercise $plank;

    protected Exercise $run;

    protected MuscleGroup $chest;

    protected MuscleGroup $triceps;

    protected MuscleGroup $quads;

    protected function setUp(): void
    {
        parent::setUp();
        $this->gym = $this->makeGym();
        $this->coach = $this->coachOf($this->gym);
        $this->playerUser = $this->playerOf($this->gym, $this->coach);

        $this->chest = MuscleGroup::factory()->create(['slug' => 'chest-t']);
        $this->triceps = MuscleGroup::factory()->create(['slug' => 'triceps-t']);
        $this->quads = MuscleGroup::factory()->create(['slug' => 'quads-t', 'region' => 'lower_body']);

        $this->bench = $this->exercise('weight_reps', [$this->chest->id => 'primary', $this->triceps->id => 'secondary']);
        $this->incline = $this->exercise('weight_reps', [$this->chest->id => 'primary']);
        $this->squat = $this->exercise('weight_reps', [$this->quads->id => 'primary']);
        $this->plank = $this->exercise('time', []);
        $this->run = $this->exercise('distance', [$this->quads->id => 'primary']);

        (new M04TrainingSeeder())->seedNotificationTemplates();
    }

    protected function exercise(string $tracking, array $muscles, array $attrs = []): Exercise
    {
        $e = Exercise::factory()->create(['tracking_type' => $tracking] + $attrs);
        foreach ($muscles as $id => $role) {
            DB::table('exercise_muscle')->insert(['exercise_id' => $e->id, 'muscle_group_id' => $id, 'role' => $role]);
        }

        return $e;
    }

    protected function playerId(?User $user = null): int
    {
        return ($user ?? $this->playerUser)->player->id;
    }

    protected function workoutPayload(array $overrides = []): array
    {
        return array_merge([
            'name' => ['en' => 'Push Day', 'ar' => 'يوم الدفع'],
            'difficulty' => 'intermediate',
            'estimated_duration_minutes' => 50,
            'notes' => 'Warm up well.',
            'groups' => [['key' => 'A', 'type' => 'superset', 'rounds' => 3, 'rest_seconds' => 90]],
            'exercises' => [
                ['exercise_id' => $this->bench->id, 'rest_seconds' => 120, 'sets' => [
                    ['set_type' => 'warmup', 'reps' => 10, 'weight_kg' => 40],
                    ['set_type' => 'working', 'min_reps' => 6, 'max_reps' => 8, 'weight_kg' => 80, 'rpe' => 8],
                    ['set_type' => 'working', 'min_reps' => 6, 'max_reps' => 8, 'weight_kg' => 80, 'rpe' => 8],
                ]],
                ['exercise_id' => $this->incline->id, 'group_key' => 'A', 'sets' => [
                    ['min_reps' => 8, 'max_reps' => 12, 'weight_kg' => 30],
                ]],
                ['exercise_id' => $this->plank->id, 'group_key' => 'A', 'sets' => [
                    ['duration_seconds' => 45],
                ]],
            ],
        ], $overrides);
    }

    protected function createWorkout(array $overrides = [], ?User $as = null): int
    {
        $res = $this->actingAsUser($as ?? $this->coach)->postJson('/api/v1/coach/workouts', $this->workoutPayload($overrides));
        $res->assertCreated();

        return (int) $res->json('data.id');
    }

    /** Published program: $weeks weeks, workout on day 1 and day 3. */
    protected function createProgram(int $workoutId, int $weeks = 2, array $extra = []): int
    {
        $weekRows = [];
        for ($w = 1; $w <= $weeks; $w++) {
            $weekRows[] = ['week_number' => $w, 'days' => [
                ['day_number' => 1, 'workouts' => [['workout_id' => $workoutId]]],
                ['day_number' => 2, 'is_rest_day' => true],
                ['day_number' => 3, 'workouts' => [['workout_id' => $workoutId]]],
            ]];
        }
        $res = $this->actingAsUser($this->coach)->postJson('/api/v1/coach/programs', array_merge([
            'name' => 'Test Program',
            'phases' => [['name' => 'Phase 1', 'weeks' => $weekRows]],
        ], $extra));
        $res->assertCreated();
        $id = (int) $res->json('data.id');
        $this->actingAsUser($this->coach)->postJson("/api/v1/coach/programs/$id/publish")->assertOk();

        return $id;
    }

    protected function assign(int $programId, array $playerIds, string $start)
    {
        return $this->actingAsUser($this->coach)->postJson("/api/v1/coach/programs/$programId/assign", [
            'player_ids' => $playerIds, 'start_date' => $start,
        ]);
    }

    /** Ad-hoc assign a workout to the player on a date; returns scheduled workout id. */
    protected function assignWorkout(int $workoutId, string $date, ?User $player = null): int
    {
        $res = $this->actingAsUser($this->coach)->postJson("/api/v1/coach/workouts/$workoutId/assign", [
            'player_id' => $this->playerId($player), 'date' => $date,
        ]);
        $res->assertSuccessful();

        return (int) $res->json('data.id');
    }

    protected function start(int $scheduledId, ?string $key = null, array $extra = [])
    {
        return $this->actingAsUser($this->playerUser)->postJson('/api/v1/player/workout-logs', array_merge([
            'idempotency_key' => $key ?? (string) Str::uuid(), 'scheduled_workout_id' => $scheduledId,
        ], $extra));
    }

    protected function logSet(int $logId, int $exerciseLogId, int $n, array $values)
    {
        return $this->actingAsUser($this->playerUser)->putJson("/api/v1/player/workout-logs/$logId/sets",
            ['exercise_log_id' => $exerciseLogId, 'set_number' => $n] + $values);
    }

    /** Start, log the given bench sets (+ full incline/plank), complete; returns the completed log json. */
    protected function performSession(int $scheduledId, float $benchWeight, int $benchReps, ?string $completedAt = null): array
    {
        $extra = $completedAt ? ['started_at' => \Carbon\CarbonImmutable::parse($completedAt)->subHour()->toIso8601String()] : [];
        $log = $this->start($scheduledId, null, $extra)->assertSuccessful()->json('data');
        $ex = collect($log['exercises'])->keyBy('exercise_id');
        $benchLog = $ex[$this->bench->id]['id'];
        $this->logSet($log['id'], $benchLog, 1, ['set_type' => 'warmup', 'reps' => 10, 'weight_kg' => 40])->assertSuccessful();
        $this->logSet($log['id'], $benchLog, 2, ['reps' => $benchReps, 'weight_kg' => $benchWeight, 'rpe' => 8])->assertSuccessful();
        $this->logSet($log['id'], $benchLog, 3, ['reps' => $benchReps, 'weight_kg' => $benchWeight, 'rpe' => 8])->assertSuccessful();
        $this->logSet($log['id'], $ex[$this->incline->id]['id'], 1, ['reps' => 10, 'weight_kg' => 30])->assertSuccessful();
        $this->logSet($log['id'], $ex[$this->plank->id]['id'], 1, ['duration_seconds' => 50])->assertSuccessful();

        return $this->actingAsUser($this->playerUser)->postJson("/api/v1/player/workout-logs/{$log['id']}/complete",
            array_filter(['completed_at' => $completedAt, 'rpe_session' => 8]))->assertOk()->json();
    }
}
