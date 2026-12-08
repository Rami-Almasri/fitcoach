<?php

namespace App\Services\Training;

use App\Events\ProgramAssigned;
use App\Models\Player;
use App\Models\Program;
use App\Models\ProgramAssignment;
use App\Models\ProgramWeek;
use App\Models\ScheduledWorkout;
use App\Models\User;
use App\Models\Workout;
use App\Services\Notifications\NotificationService;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Assigns programs / single workouts to players and manages the resulting schedule.
 *
 * On assignment every program day workout becomes a `scheduled_workouts` row pointing at a per-player deep
 * copy of the workout (snapshot), so later edits to the program or template never silently change an
 * in-flight plan. Generation runs inside a transaction; (program_id, player_id, start_date) is unique,
 * making the operation idempotent.
 */
class ProgramAssignmentService
{
    public function __construct(
        private WorkoutBuilderService $workouts,
        private TrainingClock $clock,
        private NotificationService $notifications,
    ) {
    }

    /**
     * @param  array<int,Player>  $players
     * @return array<int,array{assignment:ProgramAssignment,created:bool}>
     */
    public function assignMany(Program $program, iterable $players, string $startDate, User $by, ?string $timezone = null,
        ?string $notes = null, bool $notify = true): array
    {
        $this->ensureAssignable($program);
        $results = [];
        foreach ($players as $player) {
            $results[] = $this->assign($program, $player, $startDate, $by, $timezone, $notes, $notify);
        }

        return $results;
    }

    /** @return array{assignment:ProgramAssignment,created:bool} */
    public function assign(Program $program, Player $player, string $startDate, User $by, ?string $timezone = null,
        ?string $notes = null, bool $notify = true): array
    {
        $this->ensureAssignable($program);
        $startDate = CarbonImmutable::parse($startDate)->toDateString();

        $existing = $this->findExisting($program, $player, $startDate);
        if ($existing && $existing->isOpen()) {
            return ['assignment' => $existing, 'created' => false];
        }

        try {
            $assignment = DB::transaction(function () use ($program, $player, $startDate, $by, $timezone, $notes, $existing) {
                if ($existing) {
                    // Re-assigning the same program/date after a cancel/replace: reactivate and regenerate.
                    $existing = ProgramAssignment::whereKey($existing->id)->lockForUpdate()->firstOrFail();
                    if ($existing->isOpen()) {
                        return $existing;
                    }
                    ScheduledWorkout::where('program_assignment_id', $existing->id)
                        ->whereIn('status', ['scheduled', 'cancelled'])->whereNull('completed_workout_log_id')
                        ->whereDoesntHave('logs')->get()->each(fn ($sw) => $this->deleteScheduled($sw));
                    $existing->forceFill([
                        'status' => 'active', 'assigned_by' => $by->id, 'notes' => $notes ?? $existing->notes,
                        'paused_at' => null, 'paused_on' => null, 'resumed_at' => null, 'replaced_by_id' => null,
                        'total_paused_days' => 0,
                    ])->save();
                    $assignment = $existing;
                } else {
                    $assignment = ProgramAssignment::create([
                        'gym_id' => $player->gym_id,
                        'program_id' => $program->id,
                        'player_id' => $player->id,
                        'assigned_by' => $by->id,
                        'start_date' => $startDate,
                        'timezone' => $timezone ?: $this->clock->timezoneFor($player),
                        'status' => 'active',
                        'notes' => $notes,
                    ]);
                }
                $this->generate($assignment, $program, $by);
                $this->afterCommitAssigned($assignment);

                return $assignment;
            });
        } catch (UniqueConstraintViolationException) {
            // Concurrent duplicate request: return the row the other request created.
            return ['assignment' => $this->findExisting($program, $player, $startDate), 'created' => false];
        }

        if ($notify) {
            DB::afterCommit(fn () => $this->notifyAssigned($assignment, $program, $player, $by));
        }

        return ['assignment' => $assignment, 'created' => true];
    }

    private function findExisting(Program $program, Player $player, string $startDate): ?ProgramAssignment
    {
        return ProgramAssignment::where('program_id', $program->id)->where('player_id', $player->id)
            ->whereDate('start_date', $startDate)->first();
    }

    public function ensureAssignable(Program $program): void
    {
        if ($program->status !== 'published') {
            throw ValidationException::withMessages(['program' => [__('training.program_not_published')]]);
        }
    }

    /** Generate scheduled workouts (per-player workout snapshots) for an assignment. */
    public function generate(ProgramAssignment $assignment, Program $program, User $by): int
    {
        $weeks = ProgramWeek::where('program_id', $program->id)->orderBy('week_number')
            ->with(['days.dayWorkouts.workout' => fn ($q) => $q->with(['groups', 'exercises.sets'])])
            ->get();
        if ($weeks->isEmpty()) {
            throw ValidationException::withMessages(['program' => [__('training.program_empty')]]);
        }

        $start = CarbonImmutable::parse($assignment->start_date->toDateString());
        $count = 0;
        $maxWeek = 1;
        foreach ($weeks as $week) {
            $maxWeek = max($maxWeek, $week->week_number);
            foreach ($week->days as $day) {
                if ($day->is_rest_day) {
                    continue;
                }
                $date = $start->addDays(($week->week_number - 1) * 7 + ($day->day_number - 1))->toDateString();
                foreach ($day->dayWorkouts as $dw) {
                    if (! $dw->workout) {
                        continue;
                    }
                    $copy = $this->snapshot($dw->workout, $assignment->player_id, $by);
                    ScheduledWorkout::create([
                        'gym_id' => $assignment->gym_id,
                        'player_id' => $assignment->player_id,
                        'program_assignment_id' => $assignment->id,
                        'program_day_id' => $day->id,
                        'workout_id' => $copy->id,
                        'source_workout_id' => $dw->workout_id,
                        'assigned_by' => $by->id,
                        'scheduled_date' => $date,
                        'week_number' => $week->week_number,
                        'day_number' => $day->day_number,
                        'order' => $dw->order,
                        'status' => 'scheduled',
                    ]);
                    $count++;
                }
            }
        }
        if ($count === 0) {
            throw ValidationException::withMessages(['program' => [__('training.program_empty')]]);
        }

        $assignment->forceFill(['end_date' => $start->addDays($maxWeek * 7 - 1)->toDateString()])->save();

        return $count;
    }

    private function snapshot(Workout $workout, int $playerId, User $by): Workout
    {
        return $this->workouts->copy($workout, [
            'player_id' => $playerId, 'program_id' => null, 'is_template' => false, 'status' => 'active',
            'template_category' => null,
        ]);
    }

    private function afterCommitAssigned(ProgramAssignment $assignment): void
    {
        DB::afterCommit(fn () => event(new ProgramAssigned($assignment)));
        audit('program.assigned', $assignment, ['player_id' => $assignment->player_id, 'program_id' => $assignment->program_id]);
    }

    private function notifyAssigned(ProgramAssignment $assignment, Program $program, Player $player, User $by): void
    {
        $player->loadMissing('user');
        if (! $player->user) {
            return;
        }
        $this->notifications->notify($player->user, 'program.assigned', [
            'player_name' => $player->user->name,
            'program_name' => $program->name,
            'coach_name' => $by->name,
            'start_date' => $assignment->start_date->toDateString(),
            'assignment_id' => $assignment->id,
        ], ['program_assignment_id' => $assignment->id]);
    }

    public function pause(ProgramAssignment $assignment): ProgramAssignment
    {
        return DB::transaction(function () use ($assignment) {
            $assignment = ProgramAssignment::whereKey($assignment->id)->lockForUpdate()->firstOrFail();
            if ($assignment->status === 'paused') {
                return $assignment;
            }
            $this->ensureStatus($assignment, ['active']);
            $player = Player::findOrFail($assignment->player_id);
            $assignment->forceFill([
                'status' => 'paused', 'paused_at' => now(), 'paused_on' => $this->clock->today($player), 'resumed_at' => null,
            ])->save();

            return $assignment;
        });
    }

    /** Resume: shifts every still-scheduled workout dated on/after the pause date by the paused days. */
    public function resume(ProgramAssignment $assignment): ProgramAssignment
    {
        return DB::transaction(function () use ($assignment) {
            $assignment = ProgramAssignment::whereKey($assignment->id)->lockForUpdate()->firstOrFail();
            if ($assignment->status === 'active') {
                return $assignment;
            }
            $this->ensureStatus($assignment, ['paused']);
            $player = Player::findOrFail($assignment->player_id);
            $today = CarbonImmutable::parse($this->clock->today($player));
            $pausedOn = CarbonImmutable::parse(($assignment->paused_on ?? $assignment->paused_at)->toDateString());
            $days = max(0, (int) $pausedOn->diffInDays($today));

            if ($days > 0) {
                ScheduledWorkout::where('program_assignment_id', $assignment->id)
                    ->where('status', 'scheduled')
                    ->whereDate('scheduled_date', '>=', $pausedOn->toDateString())
                    ->update(['scheduled_date' => DB::raw('DATE_ADD(scheduled_date, INTERVAL '.(int) $days.' DAY)'), 'updated_at' => now()]);
            }
            $assignment->forceFill([
                'status' => 'active',
                'resumed_at' => now(),
                'paused_at' => null,
                'paused_on' => null,
                'total_paused_days' => $assignment->total_paused_days + $days,
                'end_date' => $assignment->end_date?->copy()->addDays($days)->toDateString(),
            ])->save();

            return $assignment;
        });
    }

    public function cancel(ProgramAssignment $assignment, string $status = 'cancelled', ?Player $player = null): ProgramAssignment
    {
        return DB::transaction(function () use ($assignment, $status, $player) {
            $assignment = ProgramAssignment::whereKey($assignment->id)->lockForUpdate()->firstOrFail();
            if (in_array($assignment->status, ['cancelled', 'replaced', 'completed'], true)) {
                return $assignment;
            }
            $player ??= Player::findOrFail($assignment->player_id);
            ScheduledWorkout::where('program_assignment_id', $assignment->id)
                ->where('status', 'scheduled')
                ->whereDate('scheduled_date', '>=', $this->clock->today($player))
                ->update(['status' => 'cancelled', 'updated_at' => now()]);
            $assignment->forceFill(['status' => $status, 'paused_at' => null, 'paused_on' => null])->save();

            return $assignment;
        });
    }

    /** @return array{assignment:ProgramAssignment,created:bool,replaced:ProgramAssignment} */
    public function replace(ProgramAssignment $assignment, Program $program, ?string $startDate, User $by, ?string $notes = null): array
    {
        $this->ensureAssignable($program);
        $this->ensureStatus($assignment, ['active', 'paused']);

        return DB::transaction(function () use ($assignment, $program, $startDate, $by, $notes) {
            $player = Player::findOrFail($assignment->player_id);
            $old = $this->cancel($assignment, 'replaced', $player);
            $result = $this->assign($program, $player, $startDate ?: $this->clock->today($player), $by, $assignment->timezone, $notes);
            $old->forceFill(['replaced_by_id' => $result['assignment']->id])->save();

            return $result + ['replaced' => $old];
        });
    }

    public function reschedule(ScheduledWorkout $scheduled, string $date): ScheduledWorkout
    {
        return DB::transaction(function () use ($scheduled, $date) {
            $scheduled = ScheduledWorkout::whereKey($scheduled->id)->lockForUpdate()->firstOrFail();
            if (! in_array($scheduled->status, ['scheduled', 'missed', 'skipped'], true)) {
                throw ValidationException::withMessages(['status' => [__('training.cannot_reschedule')]]);
            }
            $scheduled->forceFill(['scheduled_date' => $date, 'status' => 'scheduled'])->save();

            return $scheduled;
        });
    }

    /** Ad-hoc single workout assignment (idempotent per source workout / player / date). */
    public function assignWorkout(Workout $source, Player $player, string $date, User $by, ?string $notes = null, bool $notify = true): array
    {
        $date = CarbonImmutable::parse($date)->toDateString();
        $existing = ScheduledWorkout::where('player_id', $player->id)->whereNull('program_assignment_id')
            ->where('source_workout_id', $source->id)->whereDate('scheduled_date', $date)
            ->where('status', '!=', 'cancelled')->first();
        if ($existing) {
            return ['scheduled' => $existing, 'created' => false];
        }

        $scheduled = DB::transaction(function () use ($source, $player, $date, $by, $notes) {
            $copy = $this->snapshot($source, $player->id, $by);

            return ScheduledWorkout::create([
                'gym_id' => $player->gym_id,
                'player_id' => $player->id,
                'workout_id' => $copy->id,
                'source_workout_id' => $source->id,
                'assigned_by' => $by->id,
                'scheduled_date' => $date,
                'status' => 'scheduled',
                'notes' => $notes,
            ]);
        });

        if ($notify) {
            DB::afterCommit(function () use ($scheduled, $source, $player, $by, $date) {
                $player->loadMissing('user');
                if ($player->user) {
                    $this->notifications->notify($player->user, 'workout.assigned', [
                        'player_name' => $player->user->name,
                        'workout_name' => $source->name,
                        'coach_name' => $by->name,
                        'date' => $date,
                        'scheduled_workout_id' => $scheduled->id,
                    ], ['scheduled_workout_id' => $scheduled->id]);
                }
            });
        }

        return ['scheduled' => $scheduled, 'created' => true];
    }

    private function deleteScheduled(ScheduledWorkout $sw): void
    {
        $workoutId = $sw->workout_id;
        $sw->delete();
        Workout::whereKey($workoutId)->whereNotNull('player_id')->forceDelete();
    }

    private function ensureStatus(ProgramAssignment $assignment, array $allowed): void
    {
        if (! in_array($assignment->status, $allowed, true)) {
            throw ValidationException::withMessages(['status' => [__('training.invalid_assignment_status', ['status' => $assignment->status])]]);
        }
    }

    /** Progress counters for an assignment. */
    public function progress(ProgramAssignment $assignment): array
    {
        $counts = ScheduledWorkout::where('program_assignment_id', $assignment->id)
            ->selectRaw('status, count(*) as c')->groupBy('status')->pluck('c', 'status');
        $total = (int) $counts->except('cancelled')->sum();

        return [
            'total' => $total,
            'completed' => (int) ($counts['completed'] ?? 0),
            'partial' => (int) ($counts['partial'] ?? 0),
            'missed' => (int) ($counts['missed'] ?? 0),
            'skipped' => (int) ($counts['skipped'] ?? 0),
            'remaining' => (int) ($counts['scheduled'] ?? 0),
            'cancelled' => (int) ($counts['cancelled'] ?? 0),
            'percent_complete' => $total ? round(((int) ($counts['completed'] ?? 0) + (int) ($counts['partial'] ?? 0)) / $total * 100, 1) : 0,
        ];
    }
}
