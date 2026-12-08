<?php

namespace App\Services\Training;

use App\Events\PersonalRecordCreated;
use App\Events\WorkoutCompleted;
use App\Models\Exercise;
use App\Models\Player;
use App\Models\ScheduledWorkout;
use App\Models\Workout;
use App\Models\WorkoutExerciseLog;
use App\Models\WorkoutLog;
use App\Models\WorkoutSetLog;
use App\Services\Notifications\NotificationService;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Workout execution: start → upsert sets → skip / substitute → complete | abandon.
 * Every mutation is retry-safe (idempotency key on start, natural key (exercise_log, set_number) on sets,
 * status guard + row lock on complete).
 */
class WorkoutLogService
{
    public function __construct(
        private PersonalRecordService $records,
        private ProgressionService $progression,
        private NotificationService $notifications,
    ) {
    }

    /** @return array{log:WorkoutLog,created:bool} */
    public function start(Player $player, array $data): array
    {
        $key = (string) $data['idempotency_key'];
        if ($existing = WorkoutLog::where('player_id', $player->id)->where('idempotency_key', $key)->first()) {
            return ['log' => $existing, 'created' => false];
        }

        try {
            return DB::transaction(function () use ($player, $data, $key) {
                $scheduled = null;
                $workout = null;
                if (! empty($data['scheduled_workout_id'])) {
                    $scheduled = ScheduledWorkout::where('player_id', $player->id)
                        ->whereKey($data['scheduled_workout_id'])->lockForUpdate()->firstOrFail();
                    if (in_array($scheduled->status, ['completed', 'cancelled'], true)) {
                        throw ValidationException::withMessages(['scheduled_workout_id' => [__('training.scheduled_not_startable')]]);
                    }
                    $active = WorkoutLog::where('scheduled_workout_id', $scheduled->id)->where('status', 'in_progress')->first();
                    if ($active) {
                        return ['log' => $active, 'created' => false];
                    }
                    $workout = Workout::withTrashed()->find($scheduled->workout_id);
                } elseif (! empty($data['workout_id'])) {
                    $workout = Workout::where('player_id', $player->id)->whereKey($data['workout_id'])->firstOrFail();
                }

                $startedAt = isset($data['started_at']) ? CarbonImmutable::parse($data['started_at']) : now();
                $log = WorkoutLog::create([
                    'gym_id' => $player->gym_id,
                    'player_id' => $player->id,
                    'scheduled_workout_id' => $scheduled?->id,
                    'workout_id' => $workout?->id,
                    'started_at' => $startedAt,
                    'client_started_at' => $data['started_at'] ?? null,
                    'status' => 'in_progress',
                    'idempotency_key' => $key,
                    'notes' => $data['notes'] ?? null,
                ]);

                if ($workout) {
                    $rows = [];
                    $now = now();
                    foreach ($workout->exercises()->get() as $i => $we) {
                        $rows[] = [
                            'workout_log_id' => $log->id, 'exercise_id' => $we->exercise_id, 'workout_exercise_id' => $we->id,
                            'order' => $i, 'skipped' => false, 'created_at' => $now, 'updated_at' => $now,
                        ];
                    }
                    if ($rows) {
                        WorkoutExerciseLog::insert($rows);
                    }
                }

                return ['log' => $log, 'created' => true];
            });
        } catch (UniqueConstraintViolationException) {
            return ['log' => WorkoutLog::where('player_id', $player->id)->where('idempotency_key', $key)->firstOrFail(), 'created' => false];
        }
    }

    /** Add an extra (unprescribed) exercise to an in-progress log. */
    public function addExercise(WorkoutLog $log, Exercise $exercise, ?string $notes = null): WorkoutExerciseLog
    {
        $this->ensureInProgress($log);

        return DB::transaction(function () use ($log, $exercise, $notes) {
            $order = (int) WorkoutExerciseLog::where('workout_log_id', $log->id)->lockForUpdate()->max('order') + 1;

            return WorkoutExerciseLog::create([
                'workout_log_id' => $log->id, 'exercise_id' => $exercise->id, 'order' => $order, 'notes' => $notes,
            ]);
        });
    }

    /** Insert or update one set (natural key: exercise_log_id + set_number) — safe to retry. */
    public function upsertSet(WorkoutLog $log, WorkoutExerciseLog $exerciseLog, array $data): WorkoutSetLog
    {
        $this->ensureInProgress($log);
        $exercise = Exercise::withTrashed()->findOrFail($exerciseLog->exercise_id);

        $bad = TrackingFields::disallowed($data, $exercise->tracking_type, true);
        if ($bad) {
            throw ValidationException::withMessages(collect($bad)->mapWithKeys(fn ($f) => [
                $f => [__('training.field_not_applicable', ['field' => $f, 'type' => $exercise->tracking_type])],
            ])->all());
        }

        $allowed = TrackingFields::logFor($exercise->tracking_type);
        $values = ['set_type' => $data['set_type'] ?? 'working', 'notes' => $data['notes'] ?? null];
        foreach (TrackingFields::LOG_METRICS as $f) {
            $values[$f] = in_array($f, $allowed, true) ? ($data[$f] ?? null) : null;
        }
        $warmup = $values['set_type'] === 'warmup';
        $weight = $values['weight_kg'] !== null ? (float) $values['weight_kg'] : null;
        $reps = $values['reps'] !== null ? (int) $values['reps'] : null;

        $values['volume_kg'] = (! $warmup && $exercise->tracksWeight() && $weight && $reps) ? round($weight * $reps, 2) : 0;
        $values['estimated_1rm'] = (! $warmup && $exercise->tracking_type === 'weight_reps')
            ? PersonalRecordService::estimateOneRepMax($weight, $reps) : null;
        $values['completed_at'] = $data['completed_at'] ?? null;
        $values['performed_at'] = isset($data['completed_at']) ? CarbonImmutable::parse($data['completed_at']) : now();
        $values['player_id'] = $log->player_id;
        $values['exercise_id'] = $exerciseLog->exercise_id;

        return DB::transaction(function () use ($exerciseLog, $data, $values) {
            if ($exerciseLog->skipped) {
                $exerciseLog->forceFill(['skipped' => false])->save();
            }

            return WorkoutSetLog::updateOrCreate(
                ['exercise_log_id' => $exerciseLog->id, 'set_number' => (int) $data['set_number']],
                $values
            );
        });
    }

    public function deleteSet(WorkoutLog $log, WorkoutSetLog $set): void
    {
        $this->ensureInProgress($log);
        $set->delete();
    }

    public function skip(WorkoutLog $log, WorkoutExerciseLog $exerciseLog, bool $skipped = true, ?string $notes = null): WorkoutExerciseLog
    {
        $this->ensureInProgress($log);
        $exerciseLog->forceFill(['skipped' => $skipped] + ($notes !== null ? ['notes' => $notes] : []))->save();

        return $exerciseLog;
    }

    /**
     * Substitution rules: allowed when the original exercise allows substitution, the prescription override is not
     * false, and either the gym setting `workout.allow_player_substitution` is on or the coach explicitly allowed it
     * on the prescription (allow_substitution = true). The substitute must be a configured alternative of the
     * original exercise or share at least one primary muscle with it. No sets may be logged yet.
     */
    public function substitute(WorkoutLog $log, WorkoutExerciseLog $exerciseLog, int $exerciseId): WorkoutExerciseLog
    {
        $this->ensureInProgress($log);
        $originalId = $exerciseLog->substituted_from_exercise_id ?? $exerciseLog->exercise_id;
        $original = Exercise::withTrashed()->with('primaryMuscles:id')->findOrFail($originalId);
        $prescription = $exerciseLog->workout_exercise_id ? $exerciseLog->workoutExercise()->first() : null;

        if (! $this->substitutionAllowed($original, $prescription?->allow_substitution)) {
            throw ValidationException::withMessages(['exercise_id' => [__('training.substitution_not_allowed')]]);
        }
        if ($exerciseLog->setLogs()->exists()) {
            throw ValidationException::withMessages(['exercise_id' => [__('training.substitution_sets_logged')]]);
        }
        if ($exerciseId === $originalId) {
            // Revert to the prescribed exercise.
            $exerciseLog->forceFill(['exercise_id' => $originalId, 'substituted_from_exercise_id' => null])->save();

            return $exerciseLog;
        }

        $candidate = Exercise::with('primaryMuscles:id')->find($exerciseId);
        if (! $candidate || ! $this->isValidSubstitute($original, $candidate)) {
            throw ValidationException::withMessages(['exercise_id' => [__('training.substitute_not_related')]]);
        }

        $exerciseLog->forceFill(['exercise_id' => $candidate->id, 'substituted_from_exercise_id' => $originalId])->save();

        return $exerciseLog;
    }

    public function substitutionAllowed(Exercise $original, ?bool $override): bool
    {
        if (! $original->allow_substitution || $override === false) {
            return false;
        }

        return $override === true || (bool) settings('workout.allow_player_substitution', false);
    }

    public function isValidSubstitute(Exercise $original, Exercise $candidate): bool
    {
        if ($candidate->id === $original->id) {
            return false;
        }
        $isAlternative = DB::table('exercise_relations')->where('exercise_id', $original->id)
            ->where('related_exercise_id', $candidate->id)->where('type', 'alternative')->exists();
        if ($isAlternative) {
            return true;
        }
        $a = $original->primaryMuscles->pluck('id')->all();
        $b = $candidate->primaryMuscles->pluck('id')->all();

        return count(array_intersect($a, $b)) > 0;
    }

    /**
     * Finalize a log. Idempotent: completing an already-completed log returns it unchanged (no new PRs/events).
     *
     * @return array{log:WorkoutLog,created:bool,records:Collection}
     */
    public function complete(WorkoutLog $log, array $data = [], bool $notify = true): array
    {
        $result = DB::transaction(function () use ($log, $data) {
            $log = WorkoutLog::whereKey($log->id)->lockForUpdate()->firstOrFail();
            if ($log->status === 'completed') {
                return ['log' => $log, 'created' => false, 'records' => collect()];
            }
            if ($log->status !== 'in_progress') {
                throw ValidationException::withMessages(['status' => [__('training.log_not_in_progress')]]);
            }

            $log->load(['exerciseLogs.exercise', 'exerciseLogs.setLogs', 'exerciseLogs.workoutExercise.sets']);
            $working = $log->exerciseLogs->flatMap(fn ($el) => $el->setLogs)->reject(fn ($s) => $s->isWarmup());

            $completedAt = isset($data['completed_at']) ? CarbonImmutable::parse($data['completed_at']) : CarbonImmutable::now();
            $startedAt = $log->started_at ? CarbonImmutable::parse($log->started_at) : $completedAt;
            $duration = $data['duration_seconds'] ?? max(0, $startedAt->diffInSeconds($completedAt, false));

            $log->forceFill([
                'status' => 'completed',
                'completed_at' => $completedAt,
                'client_completed_at' => $data['completed_at'] ?? null,
                'duration_seconds' => (int) $duration,
                'total_sets' => $working->count(),
                'total_reps' => (int) $working->sum('reps'),
                'total_volume_kg' => round((float) $working->sum('volume_kg'), 2),
                'rpe_session' => $data['rpe_session'] ?? $log->rpe_session,
                'notes' => array_key_exists('notes', $data) ? $data['notes'] : $log->notes,
            ])->save();

            if ($log->scheduled_workout_id) {
                $scheduled = ScheduledWorkout::whereKey($log->scheduled_workout_id)->lockForUpdate()->first();
                if ($scheduled && $scheduled->status !== 'completed') {
                    $scheduled->forceFill([
                        'status' => $this->scheduledOutcome($log),
                        'completed_workout_log_id' => $log->id,
                    ])->save();
                }
            }

            $records = $this->records->detect($log);
            Player::whereKey($log->player_id)->update(['last_activity_at' => now()]);
            $this->progression->evaluate($log);

            return ['log' => $log, 'created' => true, 'records' => $records];
        });

        if ($result['created']) {
            $this->dispatchCompleted($result['log'], $result['records'], $notify);
        }

        return $result;
    }

    /** completed = nothing skipped and every prescribed exercise has at least its prescribed working sets. */
    public function scheduledOutcome(WorkoutLog $log): string
    {
        $anyLogged = false;
        $full = true;
        foreach ($log->exerciseLogs as $el) {
            $logged = $el->setLogs->reject(fn ($s) => $s->isWarmup())->count();
            $anyLogged = $anyLogged || $el->setLogs->isNotEmpty();
            if (! $el->workout_exercise_id) {
                continue; // extra exercise
            }
            $prescribed = $el->workoutExercise ? $el->workoutExercise->sets->where('set_type', '!=', 'warmup')->count() : 0;
            if ($el->skipped || $logged < max(1, $prescribed)) {
                $full = false;
            }
        }

        return $anyLogged && $full ? 'completed' : 'partial';
    }

    private function dispatchCompleted(WorkoutLog $log, Collection $records, bool $notify): void
    {
        DB::afterCommit(function () use ($log, $records, $notify) {
            event(new WorkoutCompleted($log));
            foreach ($records as $record) {
                event(new PersonalRecordCreated($record));
            }
            if (! $notify) {
                return;
            }

            $player = Player::with(['user', 'coach.user'])->find($log->player_id);
            if (! $player) {
                return;
            }
            $workoutName = $log->workout_id ? (Workout::withTrashed()->find($log->workout_id)?->name ?? '') : '';
            if ($records->isNotEmpty() && $player->user) {
                $records->loadMissing('exercise');
                $first = $records->first();
                $this->notifications->notify($player->user, 'pr.created', [
                    'player_name' => $player->user->name,
                    'exercise_name' => $first->exercise?->name,
                    'record_type' => $first->type,
                    'value' => $first->value,
                    'unit' => $first->unit,
                    'count' => $records->count(),
                    'workout_log_id' => $log->id,
                ], ['workout_log_id' => $log->id, 'personal_record_ids' => $records->pluck('id')->all()]);
            }
            $coachUser = $player->coach?->user;
            if ($coachUser) {
                $this->notifications->notify($coachUser, 'workout.completed', [
                    'player_name' => $player->user?->name,
                    'workout_name' => $workoutName,
                    'duration_minutes' => (int) round(($log->duration_seconds ?? 0) / 60),
                    'total_volume_kg' => $log->total_volume_kg,
                    'pr_count' => $records->count(),
                    'player_id' => $player->id,
                    'workout_log_id' => $log->id,
                ], ['workout_log_id' => $log->id, 'player_id' => $player->id]);
            }
        });
    }

    public function abandon(WorkoutLog $log, ?string $notes = null): WorkoutLog
    {
        return DB::transaction(function () use ($log, $notes) {
            $log = WorkoutLog::whereKey($log->id)->lockForUpdate()->firstOrFail();
            if ($log->status === 'abandoned') {
                return $log;
            }
            $this->ensureInProgress($log);
            $log->forceFill(['status' => 'abandoned', 'notes' => $notes ?? $log->notes])->save();

            return $log;
        });
    }

    /** Player-initiated skip of a whole scheduled workout. */
    public function skipScheduled(ScheduledWorkout $scheduled, ?string $reason = null): ScheduledWorkout
    {
        if (! in_array($scheduled->status, ['scheduled', 'missed', 'skipped'], true)) {
            throw ValidationException::withMessages(['status' => [__('training.cannot_skip')]]);
        }
        $scheduled->forceFill(['status' => 'skipped', 'notes' => $reason ?? $scheduled->notes])->save();

        return $scheduled;
    }

    private function ensureInProgress(WorkoutLog $log): void
    {
        if ($log->status !== 'in_progress') {
            throw ValidationException::withMessages(['status' => [__('training.log_not_in_progress')]]);
        }
    }
}
