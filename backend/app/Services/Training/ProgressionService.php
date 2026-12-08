<?php

namespace App\Services\Training;

use App\Models\Program;
use App\Models\ProgressionSuggestion;
use App\Models\ScheduledWorkout;
use App\Models\User;
use App\Models\WorkoutExercise;
use App\Models\WorkoutLog;
use App\Models\WorkoutSet;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Rule-based progression engine (gated by setting `workout.progression_enabled`).
 *
 * Rules live on programs.progression_rules (ordered list, first matching rule wins per exercise):
 *   {"type":"rpe_cap","max_rpe":9,"action":"hold"|"decrease","decrease_kg":2.5}
 *   {"type":"repeat_on_fail"}
 *   {"type":"double_progression","increase_kg":2.5,"when":"all_sets_hit_max_reps"}
 *   {"type":"linear","increase_kg":2.5}                        (all sets hit target/min reps)
 *
 * Output is ONLY suggestions (progression_suggestions, status pending) targeting the next scheduled session of the
 * same exercise in the same assignment. A coach applies or dismisses them — never auto-applied.
 */
class ProgressionService
{
    public const RULE_TYPES = ['double_progression', 'linear', 'rpe_cap', 'repeat_on_fail'];

    public const WHEN = ['all_sets_hit_max_reps', 'all_sets_hit_target_reps'];

    /** Validation rules for programs.progression_rules (used by the program FormRequest). */
    public static function validationRules(string $prefix = 'progression_rules'): array
    {
        return [
            $prefix => ['nullable', 'array', 'max:10'],
            "$prefix.*.type" => ['required', 'string', 'in:'.implode(',', self::RULE_TYPES)],
            "$prefix.*.increase_kg" => ['required_if:'.$prefix.'.*.type,double_progression,linear', 'nullable', 'numeric', 'min:0.25', 'max:50'],
            "$prefix.*.when" => ['nullable', 'string', 'in:'.implode(',', self::WHEN)],
            "$prefix.*.max_rpe" => ['required_if:'.$prefix.'.*.type,rpe_cap', 'nullable', 'numeric', 'between:5,10'],
            "$prefix.*.action" => ['nullable', 'string', 'in:hold,decrease'],
            "$prefix.*.decrease_kg" => ['nullable', 'numeric', 'min:0.25', 'max:50'],
        ];
    }

    /** @return Collection<int,ProgressionSuggestion> */
    public function evaluate(WorkoutLog $log): Collection
    {
        $out = collect();
        if (! settings('workout.progression_enabled', true) || ! $log->scheduled_workout_id) {
            return $out;
        }
        $scheduled = ScheduledWorkout::with('assignment')->find($log->scheduled_workout_id);
        $assignment = $scheduled?->assignment;
        if (! $assignment) {
            return $out;
        }
        $program = Program::withTrashed()->find($assignment->program_id);
        $rules = array_values(array_filter((array) ($program?->progression_rules ?? []), 'is_array'));
        if (! $rules) {
            return $out;
        }

        $log->loadMissing(['exerciseLogs.exercise', 'exerciseLogs.setLogs', 'exerciseLogs.workoutExercise.sets']);
        foreach ($log->exerciseLogs as $el) {
            if ($el->skipped || ! $el->exercise || ! $el->exercise->tracksWeight() || $el->substituted_from_exercise_id) {
                continue;
            }
            $logged = $el->setLogs->reject(fn ($s) => $s->isWarmup())->values();
            if ($logged->isEmpty()) {
                continue;
            }
            $prescribed = $el->workoutExercise ? $el->workoutExercise->sets->where('set_type', '!=', 'warmup')->values() : collect();

            $next = ScheduledWorkout::where('program_assignment_id', $assignment->id)
                ->where('status', 'scheduled')
                ->where('id', '!=', $scheduled->id)
                ->whereDate('scheduled_date', '>=', $scheduled->scheduled_date->toDateString())
                ->whereHas('workout.exercises', fn ($q) => $q->where('exercise_id', $el->exercise_id))
                ->orderBy('scheduled_date')->orderBy('order')
                ->first();
            if (! $next) {
                continue;
            }

            $decision = $this->decide($rules, $logged, $prescribed);
            if (! $decision) {
                continue;
            }
            $nextWeight = $this->prescribedWeight($next, $el->exercise_id);
            if ($nextWeight !== null && abs($nextWeight - $decision['suggested']) < 0.001) {
                continue; // next session already prescribes that load
            }

            $existing = ProgressionSuggestion::where('scheduled_workout_id', $next->id)->where('exercise_id', $el->exercise_id)->first();
            if ($existing && $existing->status !== 'pending') {
                continue; // coach already reviewed a suggestion for that session
            }
            $suggestion = ProgressionSuggestion::updateOrCreate(
                ['scheduled_workout_id' => $next->id, 'exercise_id' => $el->exercise_id],
                [
                    'gym_id' => $log->gym_id,
                    'player_id' => $log->player_id,
                    'source_workout_log_id' => $log->id,
                    'program_assignment_id' => $assignment->id,
                    'rule' => $decision['rule'],
                    'current_weight_kg' => $decision['current'],
                    'suggested_weight_kg' => $decision['suggested'],
                    'reason' => $decision['reason'],
                    'details' => $decision['details'] + ['next_prescribed_weight_kg' => $nextWeight],
                    'status' => 'pending',
                ]
            );
            $out->push($suggestion);
        }

        return $out;
    }

    /**
     * @param  array<int,array>  $rules
     * @return array{rule:string,reason:string,current:float,suggested:float,details:array}|null
     */
    public function decide(array $rules, Collection $logged, Collection $prescribed): ?array
    {
        $current = (float) $logged->max('weight_kg');
        if ($current <= 0) {
            return null;
        }
        $maxRpe = $logged->max('rpe');
        $repsDone = $logged->pluck('reps')->map(fn ($r) => (int) $r)->all();

        // Per-set targets (fall back to the last prescribed set when more sets were logged).
        $targets = [];
        foreach ($logged->values() as $i => $set) {
            $p = $prescribed->get($i) ?? $prescribed->last();
            $targets[] = [
                'min' => $p ? ($p->min_reps ?? $p->reps) : null,
                'max' => $p ? ($p->max_reps ?? $p->reps) : null,
            ];
        }
        $missedSets = $prescribed->count() > $logged->count();
        $hit = function (string $bound) use ($targets, $repsDone, $missedSets) {
            if ($missedSets) {
                return false;
            }
            foreach ($targets as $i => $t) {
                if ($t[$bound] === null || $repsDone[$i] < $t[$bound]) {
                    return false;
                }
            }

            return count($targets) > 0;
        };

        foreach ($rules as $rule) {
            $type = $rule['type'] ?? null;
            $details = ['reps' => $repsDone, 'max_rpe' => $maxRpe];

            if ($type === 'rpe_cap' && $maxRpe !== null && (float) $maxRpe > (float) ($rule['max_rpe'] ?? 10)) {
                $decrease = ($rule['action'] ?? 'hold') === 'decrease' ? (float) ($rule['decrease_kg'] ?? 2.5) : 0.0;

                return ['rule' => 'rpe_cap', 'reason' => $decrease > 0 ? 'rpe_above_cap_decrease' : 'rpe_above_cap_hold',
                    'current' => $current, 'suggested' => max(0, $current - $decrease), 'details' => $details + ['cap' => (float) $rule['max_rpe']]];
            }
            if ($type === 'repeat_on_fail' && ! $hit('min')) {
                return ['rule' => 'repeat_on_fail', 'reason' => 'missed_target_reps', 'current' => $current,
                    'suggested' => $current, 'details' => $details];
            }
            if ($type === 'double_progression') {
                $bound = ($rule['when'] ?? 'all_sets_hit_max_reps') === 'all_sets_hit_target_reps' ? 'min' : 'max';
                if ($hit($bound)) {
                    return ['rule' => 'double_progression', 'reason' => $bound === 'max' ? 'all_sets_hit_max_reps' : 'all_sets_hit_target_reps',
                        'current' => $current, 'suggested' => $current + (float) $rule['increase_kg'], 'details' => $details];
                }
            }
            if ($type === 'linear' && $hit('min')) {
                return ['rule' => 'linear', 'reason' => 'all_sets_hit_target_reps', 'current' => $current,
                    'suggested' => $current + (float) $rule['increase_kg'], 'details' => $details];
            }
        }

        return null;
    }

    private function prescribedWeight(ScheduledWorkout $scheduled, int $exerciseId): ?float
    {
        $max = WorkoutSet::whereIn('workout_exercise_id', WorkoutExercise::where('workout_id', $scheduled->workout_id)
            ->where('exercise_id', $exerciseId)->select('id'))
            ->where('set_type', '!=', 'warmup')->max('weight_kg');

        return $max === null ? null : (float) $max;
    }

    /** Apply a suggestion to the target session's per-player workout copy (working sets of that exercise). */
    public function apply(ProgressionSuggestion $suggestion, User $by, ?float $weight = null): ProgressionSuggestion
    {
        return DB::transaction(function () use ($suggestion, $by, $weight) {
            $suggestion = ProgressionSuggestion::whereKey($suggestion->id)->lockForUpdate()->firstOrFail();
            if ($suggestion->status !== 'pending') {
                throw ValidationException::withMessages(['status' => [__('training.suggestion_already_reviewed')]]);
            }
            $scheduled = ScheduledWorkout::find($suggestion->scheduled_workout_id);
            if (! $scheduled || $scheduled->status !== 'scheduled') {
                throw ValidationException::withMessages(['scheduled_workout_id' => [__('training.suggestion_target_closed')]]);
            }
            $value = $weight ?? $suggestion->suggested_weight_kg;
            WorkoutSet::whereIn('workout_exercise_id', WorkoutExercise::where('workout_id', $scheduled->workout_id)
                ->where('exercise_id', $suggestion->exercise_id)->select('id'))
                ->where('set_type', '!=', 'warmup')
                ->update(['weight_kg' => $value, 'min_weight_kg' => null, 'max_weight_kg' => null, 'percentage_1rm' => null, 'updated_at' => now()]);

            $suggestion->forceFill([
                'status' => 'applied', 'suggested_weight_kg' => $value, 'reviewed_by' => $by->id, 'reviewed_at' => now(),
            ])->save();

            return $suggestion;
        });
    }

    public function dismiss(ProgressionSuggestion $suggestion, User $by): ProgressionSuggestion
    {
        if ($suggestion->status !== 'pending') {
            throw ValidationException::withMessages(['status' => [__('training.suggestion_already_reviewed')]]);
        }
        $suggestion->forceFill(['status' => 'dismissed', 'reviewed_by' => $by->id, 'reviewed_at' => now()])->save();

        return $suggestion;
    }
}
