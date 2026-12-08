<?php

namespace App\Services\Training;

use App\Models\PersonalRecord;
use App\Models\WorkoutLog;
use App\Models\WorkoutSetLog;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Personal record detection.
 *
 * - Enabled types come from setting `workout.pr_types`; e1RM uses `workout.one_rm_formula` (reps 1–12 only).
 * - Warmup sets never count. Everything is stored in kg / reps / metres / seconds.
 * - A PR is a strict improvement over the best of the player's PREVIOUS completed logs (completed before this
 *   log). The very first performance of an exercise establishes a baseline and is not a PR.
 * - Idempotent: unique (workout_log_id, exercise_id, type) — re-running detection never duplicates.
 */
class PersonalRecordService
{
    public const EPSILON = 0.001;

    /** Which PR types apply to which tracking types, with the source column and unit. */
    private const TYPE_MAP = [
        'max_weight' => ['tracking' => ['weight_reps', 'weight_time'], 'column' => 'weight_kg', 'unit' => 'kg'],
        'max_reps' => ['tracking' => ['reps'], 'column' => 'reps', 'unit' => 'reps'],
        'estimated_1rm' => ['tracking' => ['weight_reps'], 'column' => 'estimated_1rm', 'unit' => 'kg'],
        'max_volume' => ['tracking' => ['weight_reps'], 'column' => 'volume_kg', 'unit' => 'kg'], // session volume per exercise
        'max_distance' => ['tracking' => ['distance', 'distance_time'], 'column' => 'distance_m', 'unit' => 'm'],
        'max_duration' => ['tracking' => ['time', 'weight_time'], 'column' => 'duration_seconds', 'unit' => 's'],
    ];

    public static function estimateOneRepMax(?float $weight, ?int $reps, ?string $formula = null): ?float
    {
        if ($weight === null || $reps === null || $weight <= 0 || $reps < 1 || $reps > 12) {
            return null;
        }
        if ($reps === 1) {
            return round($weight, 2);
        }
        $formula ??= (string) settings('workout.one_rm_formula', 'epley');

        $value = $formula === 'brzycki'
            ? $weight * 36 / (37 - $reps)
            : $weight * (1 + $reps / 30);

        return round($value, 2);
    }

    public function enabledTypes(): array
    {
        $types = settings('workout.pr_types', ['max_weight', 'max_reps', 'estimated_1rm', 'max_volume']);

        return array_values(array_intersect(PersonalRecord::TYPES, is_array($types) ? $types : []));
    }

    /**
     * Detect and persist PRs for a completed log. Returns only NEWLY created records.
     *
     * @return Collection<int,PersonalRecord>
     */
    public function detect(WorkoutLog $log): Collection
    {
        $types = $this->enabledTypes();
        $created = new \Illuminate\Database\Eloquent\Collection();
        if (! $types) {
            return $created;
        }
        $log->loadMissing(['exerciseLogs.exercise', 'exerciseLogs.setLogs']);
        $achievedAt = $log->completed_at ?? now();

        // Group working sets by exercise (an exercise may appear more than once in a session).
        $byExercise = [];
        foreach ($log->exerciseLogs as $el) {
            if (! $el->exercise) {
                continue;
            }
            foreach ($el->setLogs as $set) {
                if ($set->isWarmup()) {
                    continue;
                }
                $byExercise[$el->exercise_id]['exercise'] = $el->exercise;
                $byExercise[$el->exercise_id]['sets'][] = $set;
            }
        }

        foreach ($byExercise as $exerciseId => $entry) {
            $tracking = $entry['exercise']->tracking_type;
            /** @var Collection<int,WorkoutSetLog> $sets */
            $sets = collect($entry['sets']);

            foreach ($types as $type) {
                $def = self::TYPE_MAP[$type];
                if (! in_array($tracking, $def['tracking'], true)) {
                    continue;
                }

                if ($type === 'max_volume') {
                    $value = (float) $sets->sum('volume_kg');
                    $bestSet = $sets->sortByDesc('volume_kg')->first();
                    $previous = $this->previousBestVolume($log, $exerciseId);
                } else {
                    $col = $def['column'];
                    $bestSet = $sets->filter(fn ($s) => $s->{$col} !== null && (float) $s->{$col} > 0)
                        ->sortByDesc(fn ($s) => (float) $s->{$col})->first();
                    if (! $bestSet) {
                        continue;
                    }
                    $value = (float) $bestSet->{$col};
                    $previous = $this->previousBest($log, $exerciseId, $col);
                }

                if ($value <= 0 || $previous === null || $value <= $previous + self::EPSILON) {
                    continue;
                }

                $record = PersonalRecord::firstOrCreate(
                    ['workout_log_id' => $log->id, 'exercise_id' => $exerciseId, 'type' => $type],
                    [
                        'gym_id' => $log->gym_id,
                        'player_id' => $log->player_id,
                        'workout_set_log_id' => $bestSet?->id,
                        'value' => round($value, 2),
                        'unit' => $def['unit'],
                        'reps' => $bestSet?->reps,
                        'weight_kg' => $bestSet?->weight_kg,
                        'previous_value' => round($previous, 2),
                        'achieved_at' => $achievedAt,
                    ]
                );
                if ($record->wasRecentlyCreated) {
                    $created->push($record);
                    if ($bestSet && ! $bestSet->is_pr) {
                        $bestSet->forceFill(['is_pr' => true])->save();
                    }
                }
            }
        }

        return $created;
    }

    private function previousQuery(WorkoutLog $log, int $exerciseId)
    {
        return DB::table('workout_set_logs as s')
            ->join('workout_exercise_logs as el', 'el.id', '=', 's.exercise_log_id')
            ->join('workout_logs as l', 'l.id', '=', 'el.workout_log_id')
            ->where('s.player_id', $log->player_id)
            ->where('s.exercise_id', $exerciseId)
            ->where('s.set_type', '!=', 'warmup')
            ->where('l.status', 'completed')
            ->where('l.id', '!=', $log->id)
            ->where('l.completed_at', '<', $log->completed_at ?? now());
    }

    private function previousBest(WorkoutLog $log, int $exerciseId, string $column): ?float
    {
        $value = $this->previousQuery($log, $exerciseId)->max('s.'.$column);

        return $value === null ? null : (float) $value;
    }

    private function previousBestVolume(WorkoutLog $log, int $exerciseId): ?float
    {
        $rows = $this->previousQuery($log, $exerciseId)
            ->groupBy('l.id')->selectRaw('SUM(s.volume_kg) as v')->pluck('v');

        return $rows->isEmpty() ? null : (float) $rows->max();
    }

    /** Current best per type for a player/exercise (from PR rows). */
    public function currentBests(int $playerId, ?int $exerciseId = null): Collection
    {
        return PersonalRecord::query()
            ->where('player_id', $playerId)
            ->when($exerciseId, fn ($q) => $q->where('exercise_id', $exerciseId))
            ->whereIn('id', fn ($q) => $q->from('personal_records as p2')
                ->selectRaw('MAX(p2.id)')
                ->where('p2.player_id', $playerId)
                ->when($exerciseId, fn ($q) => $q->where('p2.exercise_id', $exerciseId))
                ->groupBy('p2.exercise_id', 'p2.type'))
            ->with('exercise:id,name,slug,tracking_type')
            ->orderByDesc('achieved_at')
            ->get();
    }
}
