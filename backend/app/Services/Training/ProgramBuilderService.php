<?php

namespace App\Services\Training;

use App\Models\Program;
use App\Models\ProgramDay;
use App\Models\ProgramPhase;
use App\Models\ProgramWeek;
use App\Models\User;
use App\Models\Workout;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Saves programs with nested phases → weeks → days → workouts in one transaction.
 *
 * Program days never point at library workouts/templates directly: any referenced workout that is not
 * already owned by the program is deep-copied into a program-owned workout (program_id = program).
 * Later template edits therefore never change a program, and assignment snapshots per player on top of that.
 */
class ProgramBuilderService
{
    public const ATTRIBUTES = [
        'name', 'description', 'goal_id', 'difficulty', 'is_template', 'status', 'cover_media_id', 'progression_rules', 'notes',
    ];

    public function __construct(private WorkoutBuilderService $workouts)
    {
    }

    public function create(array $data, User $by): Program
    {
        return DB::transaction(function () use ($data, $by) {
            $program = new Program(['created_by' => $by->id, 'status' => 'draft']);
            $this->fillAttributes($program, $data);
            $program->save();
            if (array_key_exists('phases', $data)) {
                $this->syncStructure($program, $data['phases'] ?? [], $by);
            }

            return $program;
        });
    }

    public function update(Program $program, array $data, User $by): Program
    {
        return DB::transaction(function () use ($program, $data, $by) {
            $program = Program::whereKey($program->id)->lockForUpdate()->firstOrFail();
            $this->fillAttributes($program, $data);
            $program->save();
            if (array_key_exists('phases', $data)) {
                $this->syncStructure($program, $data['phases'] ?? [], $by);
            }
            $program->touch();

            return $program;
        });
    }

    public function fillAttributes(Program $program, array $data): void
    {
        foreach (self::ATTRIBUTES as $attr) {
            if (! array_key_exists($attr, $data)) {
                continue;
            }
            if (in_array($attr, $program->translatable, true)) {
                WorkoutBuilderService::setTranslatable($program, $attr, $data[$attr]);
            } else {
                $program->{$attr} = $data[$attr];
            }
        }
    }

    /** Replace the whole structure. Program-owned workouts still referenced are kept, others soft-deleted. */
    public function syncStructure(Program $program, array $phases, User $by): void
    {
        $program->phases()->delete(); // cascades weeks → days → day workouts

        $copies = []; // source workout id → program-owned workout id (one copy per source per save)
        foreach (array_values($phases) as $p => $phaseData) {
            $phase = new ProgramPhase(['program_id' => $program->id, 'order' => $p, 'notes' => $phaseData['notes'] ?? null]);
            WorkoutBuilderService::setTranslatable($phase, 'name', $phaseData['name'] ?? ('Phase '.($p + 1)));
            $phase->save();

            foreach (array_values($phaseData['weeks'] ?? []) as $weekData) {
                $this->createWeek($program, $phase, $weekData, $by, $copies);
            }
        }

        $this->cleanupOrphans($program);
        $this->refreshDuration($program);
    }

    /** @param array<int,int> $copies */
    public function createWeek(Program $program, ProgramPhase $phase, array $weekData, User $by, array &$copies): ProgramWeek
    {
        $week = ProgramWeek::create([
            'program_id' => $program->id,
            'phase_id' => $phase->id,
            'week_number' => (int) $weekData['week_number'],
            'notes' => $weekData['notes'] ?? null,
            'deload' => (bool) ($weekData['deload'] ?? false),
        ]);

        foreach (array_values($weekData['days'] ?? []) as $dayData) {
            $day = new ProgramDay([
                'week_id' => $week->id,
                'day_number' => (int) $dayData['day_number'],
                'is_rest_day' => (bool) ($dayData['is_rest_day'] ?? false),
            ]);
            WorkoutBuilderService::setTranslatable($day, 'name', $dayData['name'] ?? null);
            $day->save();

            if ($day->is_rest_day) {
                continue;
            }
            foreach (array_values($dayData['workouts'] ?? []) as $o => $dw) {
                $workoutId = $this->programWorkoutId($program, (int) $dw['workout_id'], $by, $copies);
                $day->dayWorkouts()->create(['workout_id' => $workoutId, 'order' => $dw['order'] ?? $o]);
            }
        }

        return $week;
    }

    /** @param array<int,int> $copies */
    private function programWorkoutId(Program $program, int $workoutId, User $by, array &$copies): int
    {
        if (isset($copies[$workoutId])) {
            return $copies[$workoutId];
        }
        $workout = Workout::find($workoutId);
        if (! $workout) {
            throw ValidationException::withMessages(['phases' => [__('training.workout_not_found', ['id' => $workoutId])]]);
        }
        if ($workout->program_id === $program->id) {
            return $copies[$workoutId] = $workout->id;
        }
        $copy = $this->workouts->copy($workout, [
            'program_id' => $program->id, 'player_id' => null, 'is_template' => false, 'status' => 'active',
            'template_category' => null, 'created_by' => $by->id,
        ]);

        return $copies[$workoutId] = $copy->id;
    }

    public function cleanupOrphans(Program $program): void
    {
        Workout::where('program_id', $program->id)
            ->whereNotIn('id', fn ($q) => $q->select('pdw.workout_id')->from('program_day_workouts as pdw')
                ->join('program_days as pd', 'pd.id', '=', 'pdw.day_id')
                ->join('program_weeks as pw', 'pw.id', '=', 'pd.week_id')
                ->where('pw.program_id', $program->id))
            ->delete();
    }

    public function refreshDuration(Program $program): void
    {
        $max = (int) ProgramWeek::where('program_id', $program->id)->max('week_number');
        if ($program->duration_weeks !== $max) {
            $program->forceFill(['duration_weeks' => $max])->saveQuietly();
        }
    }

    /** Append a week (structure payload like a phase week). */
    public function addWeek(Program $program, array $data, User $by): ProgramWeek
    {
        return DB::transaction(function () use ($program, $data, $by) {
            $phase = isset($data['phase_id'])
                ? $program->phases()->whereKey($data['phase_id'])->firstOrFail()
                : ($program->phases()->orderByDesc('order')->first()
                    ?? $program->phases()->create(['name' => ['en' => 'Phase 1'], 'order' => 0]));
            $data['week_number'] ??= ((int) ProgramWeek::where('program_id', $program->id)->max('week_number')) + 1;
            if (ProgramWeek::where('program_id', $program->id)->where('week_number', $data['week_number'])->exists()) {
                throw ValidationException::withMessages(['week_number' => [__('training.week_exists')]]);
            }
            $copies = [];
            $week = $this->createWeek($program, $phase, $data, $by, $copies);
            $this->refreshDuration($program);

            return $week;
        });
    }

    /**
     * Copy a week into target week numbers, optionally increasing absolute loads.
     * cumulative: target k-th copy gets (1 + pct)^k... implemented linearly: 1 + pct × k (k = 1..n by order).
     */
    public function copyWeek(Program $program, ProgramWeek $source, array $targets, float $loadPercent = 0, bool $cumulative = true,
        float $roundTo = 0.5, ?int $phaseId = null): array
    {
        return DB::transaction(function () use ($program, $source, $targets, $loadPercent, $cumulative, $roundTo, $phaseId) {
            $source->load(['days.dayWorkouts.workout.groups', 'days.dayWorkouts.workout.exercises.sets']);
            $phase = $phaseId ? $program->phases()->whereKey($phaseId)->firstOrFail() : $source->phase()->firstOrFail();
            $targets = collect($targets)->map(fn ($t) => (int) $t)->reject(fn ($t) => $t === $source->week_number)->unique()->sort()->values();

            $created = [];
            foreach ($targets as $k => $weekNumber) {
                ProgramWeek::where('program_id', $program->id)->where('week_number', $weekNumber)->get()->each->delete();
                $factor = 1 + ($loadPercent / 100) * ($cumulative ? ($k + 1) : 1);
                $transform = $loadPercent != 0 ? WorkoutBuilderService::loadTransform($factor, $roundTo) : null;

                $week = ProgramWeek::create([
                    'program_id' => $program->id, 'phase_id' => $phase->id, 'week_number' => $weekNumber,
                    'notes' => $source->notes, 'deload' => $source->deload,
                ]);
                foreach ($source->days as $day) {
                    $newDay = $day->replicate(['created_at', 'updated_at']);
                    $newDay->week_id = $week->id;
                    $newDay->save();
                    foreach ($day->dayWorkouts as $dw) {
                        if (! $dw->workout) {
                            continue;
                        }
                        $copy = $this->workouts->copy($dw->workout, ['program_id' => $program->id, 'player_id' => null], $transform);
                        $newDay->dayWorkouts()->create(['workout_id' => $copy->id, 'order' => $dw->order]);
                    }
                }
                $created[] = $week;
            }
            $this->cleanupOrphans($program);
            $this->refreshDuration($program);

            return $created;
        });
    }

    /** Deep copy a whole program (structure + program-owned workouts). */
    public function duplicate(Program $source, User $by, array $overrides = []): Program
    {
        return DB::transaction(function () use ($source, $by, $overrides) {
            $source->load(['phases.weeks.days.dayWorkouts.workout.groups', 'phases.weeks.days.dayWorkouts.workout.exercises.sets']);
            $copy = $source->replicate(['created_at', 'updated_at', 'deleted_at']);
            $copy->forceFill(array_merge([
                'created_by' => $by->id, 'status' => 'draft', 'source_program_id' => $source->id,
            ], $overrides));
            if (! array_key_exists('name', $overrides)) {
                $copy->setTranslations('name', collect($source->getTranslations('name'))
                    ->map(fn ($n) => $n.' '.__('training.copy_suffix'))->all());
            }
            $copy->save();

            $workoutMap = [];
            foreach ($source->phases as $phase) {
                $newPhase = $phase->replicate(['created_at', 'updated_at']);
                $newPhase->program_id = $copy->id;
                $newPhase->save();
                foreach ($phase->weeks as $week) {
                    $newWeek = $week->replicate(['created_at', 'updated_at']);
                    $newWeek->program_id = $copy->id;
                    $newWeek->phase_id = $newPhase->id;
                    $newWeek->save();
                    foreach ($week->days as $day) {
                        $newDay = $day->replicate(['created_at', 'updated_at']);
                        $newDay->week_id = $newWeek->id;
                        $newDay->save();
                        foreach ($day->dayWorkouts as $dw) {
                            if (! $dw->workout) {
                                continue;
                            }
                            $workoutMap[$dw->workout_id] ??= $this->workouts->copy($dw->workout, [
                                'program_id' => $copy->id, 'player_id' => null, 'created_by' => $by->id,
                            ])->id;
                            $newDay->dayWorkouts()->create(['workout_id' => $workoutMap[$dw->workout_id], 'order' => $dw->order]);
                        }
                    }
                }
            }

            return $copy;
        });
    }

    public function workoutCount(Program $program): int
    {
        return (int) DB::table('program_day_workouts as pdw')
            ->join('program_days as pd', 'pd.id', '=', 'pdw.day_id')
            ->join('program_weeks as pw', 'pw.id', '=', 'pd.week_id')
            ->where('pw.program_id', $program->id)
            ->count();
    }
}
