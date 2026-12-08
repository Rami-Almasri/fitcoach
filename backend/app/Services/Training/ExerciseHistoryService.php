<?php

namespace App\Services\Training;

use App\Models\Exercise;
use App\Models\PersonalRecord;
use App\Models\Player;
use App\Models\User;
use App\Models\WorkoutExerciseLog;
use App\Models\WorkoutLog;
use App\Models\WorkoutSetLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

/**
 * Per-player exercise history: sessions with sets, best set, volume, e1RM trend and PRs.
 * `summaryFor()` is the public contract used by the exercise library detail endpoint.
 */
class ExerciseHistoryService
{
    public function __construct(private PersonalRecordService $records)
    {
    }

    /** Compact summary for an exercise detail page (empty structure when the user has no player profile). */
    public function summaryFor(Exercise $exercise, User $user): array
    {
        $player = $user->relationLoaded('player') ? $user->player : $user->player()->first();
        if (! $player) {
            return ['last_session' => null, 'best_e1rm' => null, 'best_weight' => null, 'total_sessions' => 0, 'personal_records' => []];
        }

        return $this->summary($player, $exercise);
    }

    public function summary(Player $player, Exercise $exercise): array
    {
        $base = $this->setsQuery($player, $exercise);
        $bestE1rm = (clone $base)->whereNotNull('s.estimated_1rm')->orderByDesc('s.estimated_1rm')
            ->first(['s.estimated_1rm', 's.weight_kg', 's.reps', 'l.completed_at']);
        $bestWeight = (clone $base)->whereNotNull('s.weight_kg')->orderByDesc('s.weight_kg')
            ->first(['s.weight_kg', 's.reps', 'l.completed_at']);
        $sessions = (int) (clone $base)->distinct()->count('l.id');

        $lastLog = WorkoutLog::where('player_id', $player->id)->where('status', 'completed')
            ->whereHas('exerciseLogs', fn ($q) => $q->where('exercise_id', $exercise->id))
            ->orderByDesc('completed_at')->first();

        return [
            'last_session' => $lastLog ? $this->session($lastLog, $exercise) : null,
            'best_e1rm' => $bestE1rm ? [
                'value' => (float) $bestE1rm->estimated_1rm, 'weight_kg' => (float) $bestE1rm->weight_kg,
                'reps' => (int) $bestE1rm->reps, 'achieved_at' => $this->iso($bestE1rm->completed_at),
            ] : null,
            'best_weight' => $bestWeight ? [
                'value' => (float) $bestWeight->weight_kg, 'reps' => $bestWeight->reps !== null ? (int) $bestWeight->reps : null,
                'achieved_at' => $this->iso($bestWeight->completed_at),
            ] : null,
            'total_sessions' => $sessions,
            'personal_records' => $this->records->currentBests($player->id, $exercise->id)->map(fn (PersonalRecord $r) => [
                'id' => $r->id, 'type' => $r->type, 'value' => $r->value, 'unit' => $r->unit, 'reps' => $r->reps,
                'weight_kg' => $r->weight_kg, 'achieved_at' => $r->achieved_at?->toIso8601String(),
            ])->values()->all(),
        ];
    }

    /** Full history payload: summary + paginated sessions + trend + PR log. */
    public function history(Player $player, Exercise $exercise, int $perPage = 20): array
    {
        $paginator = $this->sessions($player, $exercise, $perPage);

        return [
            'exercise' => [
                'id' => $exercise->id, 'name' => $exercise->name, 'slug' => $exercise->slug,
                'tracking_type' => $exercise->tracking_type, 'tracks_weight' => $exercise->tracksWeight(),
            ],
            'summary' => $this->summary($player, $exercise),
            'trend' => $this->trend($player, $exercise),
            'personal_records' => PersonalRecord::where('player_id', $player->id)->where('exercise_id', $exercise->id)
                ->orderByDesc('achieved_at')->limit(50)->get()
                ->map(fn (PersonalRecord $r) => [
                    'id' => $r->id, 'type' => $r->type, 'value' => $r->value, 'previous_value' => $r->previous_value,
                    'unit' => $r->unit, 'reps' => $r->reps, 'weight_kg' => $r->weight_kg,
                    'workout_log_id' => $r->workout_log_id, 'achieved_at' => $r->achieved_at?->toIso8601String(),
                ])->all(),
            'sessions' => collect($paginator->items())->map(fn (WorkoutLog $log) => $this->session($log, $exercise))->all(),
            'sessions_meta' => [
                'current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(), 'total' => $paginator->total(),
            ],
        ];
    }

    public function sessions(Player $player, Exercise $exercise, int $perPage = 20): LengthAwarePaginator
    {
        return WorkoutLog::where('player_id', $player->id)->where('status', 'completed')
            ->whereHas('exerciseLogs', fn ($q) => $q->where('exercise_id', $exercise->id))
            ->with([
                'workout:id,name',
                'exerciseLogs' => fn ($q) => $q->where('exercise_id', $exercise->id),
                'exerciseLogs.setLogs',
            ])
            ->orderByDesc('completed_at')->orderByDesc('id')
            ->paginate(max(1, min(100, $perPage)));
    }

    public function session(WorkoutLog $log, Exercise $exercise): array
    {
        $exerciseLogs = $log->relationLoaded('exerciseLogs')
            ? $log->exerciseLogs->where('exercise_id', $exercise->id)
            : WorkoutExerciseLog::where('workout_log_id', $log->id)->where('exercise_id', $exercise->id)->with('setLogs')->get();
        $sets = $exerciseLogs->flatMap(fn ($el) => $el->setLogs)->values();
        $working = $sets->reject(fn (WorkoutSetLog $s) => $s->isWarmup());

        return [
            'workout_log_id' => $log->id,
            'date' => $log->completed_at?->toIso8601String(),
            'workout_name' => $log->relationLoaded('workout') ? $log->workout?->name : null,
            'skipped' => $exerciseLogs->every(fn ($el) => $el->skipped),
            'sets' => $sets->map(fn (WorkoutSetLog $s) => self::setArray($s))->all(),
            'best_set' => ($best = $this->bestSet($working, $exercise)) ? self::setArray($best) : null,
            'volume_kg' => $exercise->tracksWeight() ? round((float) $working->sum('volume_kg'), 2) : null,
            'total_reps' => (int) $working->sum('reps'),
            'max_weight_kg' => $working->max('weight_kg'),
            'best_e1rm' => $working->max('estimated_1rm'),
            'total_duration_seconds' => (int) $working->sum('duration_seconds'),
            'total_distance_m' => round((float) $working->sum('distance_m'), 2),
        ];
    }

    private function bestSet($working, Exercise $exercise): ?WorkoutSetLog
    {
        if ($working->isEmpty()) {
            return null;
        }
        $key = match ($exercise->tracking_type) {
            'weight_reps' => fn ($s) => [$s->estimated_1rm ?? 0, $s->weight_kg ?? 0, $s->reps ?? 0],
            'weight_time' => fn ($s) => [$s->weight_kg ?? 0, $s->duration_seconds ?? 0],
            'reps' => fn ($s) => [$s->reps ?? 0],
            'time' => fn ($s) => [$s->duration_seconds ?? 0],
            default => fn ($s) => [$s->distance_m ?? 0, -($s->duration_seconds ?? 0)],
        };

        return $working->sortByDesc($key)->first();
    }

    /** Per-session series (oldest → newest, last 50 sessions): best e1RM, max weight, volume, reps. */
    public function trend(Player $player, Exercise $exercise, int $limit = 50): array
    {
        return $this->setsQuery($player, $exercise)
            ->groupBy('l.id', 'l.completed_at')
            ->orderByDesc('l.completed_at')
            ->limit($limit)
            ->selectRaw('l.id as workout_log_id, l.completed_at, MAX(s.estimated_1rm) as e1rm, MAX(s.weight_kg) as max_weight,
                SUM(s.volume_kg) as volume, SUM(s.reps) as reps, MAX(s.reps) as max_reps, MAX(s.duration_seconds) as max_duration,
                MAX(s.distance_m) as max_distance')
            ->get()
            ->reverse()
            ->map(fn ($r) => [
                'workout_log_id' => (int) $r->workout_log_id,
                'date' => $this->iso($r->completed_at),
                'estimated_1rm' => $r->e1rm !== null ? (float) $r->e1rm : null,
                'max_weight_kg' => $r->max_weight !== null ? (float) $r->max_weight : null,
                'volume_kg' => round((float) $r->volume, 2),
                'reps' => (int) $r->reps,
                'max_reps' => $r->max_reps !== null ? (int) $r->max_reps : null,
                'max_duration_seconds' => $r->max_duration !== null ? (int) $r->max_duration : null,
                'max_distance_m' => $r->max_distance !== null ? (float) $r->max_distance : null,
            ])->values()->all();
    }

    /** Last logged sets of an exercise (previous performance), excluding a given log. */
    public function previousPerformance(Player $player, int $exerciseId, ?int $excludeLogId = null): ?array
    {
        $el = WorkoutExerciseLog::query()
            ->where('exercise_id', $exerciseId)
            ->whereHas('setLogs')
            ->whereHas('workoutLog', fn ($q) => $q->where('player_id', $player->id)->where('status', 'completed')
                ->when($excludeLogId, fn ($q) => $q->where('id', '!=', $excludeLogId)))
            ->join('workout_logs', 'workout_logs.id', '=', 'workout_exercise_logs.workout_log_id')
            ->orderByDesc('workout_logs.completed_at')
            ->select('workout_exercise_logs.*', 'workout_logs.completed_at as log_completed_at')
            ->with('setLogs')
            ->first();
        if (! $el) {
            return null;
        }

        return [
            'workout_log_id' => $el->workout_log_id,
            'date' => $this->iso($el->log_completed_at),
            'sets' => $el->setLogs->map(fn ($s) => self::setArray($s))->all(),
        ];
    }

    public static function setArray(WorkoutSetLog $s): array
    {
        return [
            'id' => $s->id,
            'set_number' => $s->set_number,
            'set_type' => $s->set_type,
            'reps' => $s->reps,
            'weight_kg' => $s->weight_kg,
            'duration_seconds' => $s->duration_seconds,
            'distance_m' => $s->distance_m,
            'rpe' => $s->rpe,
            'rir' => $s->rir,
            'estimated_1rm' => $s->estimated_1rm,
            'volume_kg' => $s->volume_kg,
            'is_pr' => $s->is_pr,
            'notes' => $s->notes,
            'completed_at' => $s->completed_at?->toIso8601String(),
        ];
    }

    private function setsQuery(Player $player, Exercise $exercise)
    {
        return DB::table('workout_set_logs as s')
            ->join('workout_exercise_logs as el', 'el.id', '=', 's.exercise_log_id')
            ->join('workout_logs as l', 'l.id', '=', 'el.workout_log_id')
            ->where('s.player_id', $player->id)
            ->where('s.exercise_id', $exercise->id)
            ->where('l.status', 'completed')
            ->where('s.set_type', '!=', 'warmup');
    }

    private function iso($value): ?string
    {
        return $value ? \Carbon\CarbonImmutable::parse($value, config('app.timezone'))->toIso8601String() : null;
    }
}
