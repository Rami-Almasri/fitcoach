<?php

namespace App\Services\Training;

use App\Models\Exercise;
use App\Models\MuscleGroup;
use App\Models\Player;
use App\Models\ProgramAssignment;
use App\Models\ProgramPhase;
use App\Models\WorkoutLog;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Volume aggregation over completed logs (warmups excluded).
 *  - Exercise level: sets, reps, volume (weight × reps — only for exercises where tracksWeight()),
 *    duration and distance for the others.
 *  - Muscle level: primary muscles get full credit, secondary muscles get setting
 *    `workout.secondary_muscle_volume_factor` (default 0.5) of sets and volume.
 * Periods are LOCAL dates of the player converted to UTC bounds.
 */
class TrainingVolumeService
{
    public function __construct(private TrainingClock $clock)
    {
    }

    /** @return array{0:CarbonImmutable,1:CarbonImmutable} local dates */
    public function periodRange(Player $player, string $period, ?string $from = null, ?string $to = null): array
    {
        $tz = $this->clock->timezoneFor($player);
        if ($from || $to) {
            $f = CarbonImmutable::parse($from ?? $to, $tz)->startOfDay();
            $t = CarbonImmutable::parse($to ?? $from, $tz)->endOfDay();

            return [$f, $t];
        }
        $now = CarbonImmutable::now($tz);
        $weekStart = (int) settings('localization.first_day_of_week', 1);

        return match ($period) {
            'day' => [$now->startOfDay(), $now->endOfDay()],
            'month' => [$now->startOfMonth(), $now->endOfMonth()],
            default => [$now->startOfWeek($weekStart), $now->startOfWeek($weekStart)->addDays(6)->endOfDay()],
        };
    }

    /** Local date range covered by a program phase of an assignment. */
    public function phaseRange(ProgramAssignment $assignment, ProgramPhase $phase): array
    {
        $weeks = DB::table('program_weeks')->where('phase_id', $phase->id)->pluck('week_number');
        $start = CarbonImmutable::parse($assignment->start_date->toDateString());
        $shift = (int) $assignment->total_paused_days;

        return [
            $start->addDays(((int) $weeks->min() - 1) * 7 + $shift)->startOfDay(),
            $start->addDays((int) $weeks->max() * 7 - 1 + $shift)->endOfDay(),
        ];
    }

    private function baseSets(Player $player, CarbonImmutable $from, CarbonImmutable $to): Builder
    {
        return DB::table('workout_set_logs as s')
            ->join('workout_exercise_logs as el', 'el.id', '=', 's.exercise_log_id')
            ->join('workout_logs as l', 'l.id', '=', 'el.workout_log_id')
            ->where('l.player_id', $player->id)
            ->where('l.status', 'completed')
            ->whereBetween('l.completed_at', [$from->utc(), $to->utc()])
            ->where('s.set_type', '!=', 'warmup');
    }

    public function byExercise(Player $player, CarbonImmutable $from, CarbonImmutable $to): array
    {
        $rows = $this->baseSets($player, $from, $to)
            ->groupBy('s.exercise_id')
            ->selectRaw('s.exercise_id, COUNT(*) as sets, COALESCE(SUM(s.reps),0) as reps, COALESCE(SUM(s.volume_kg),0) as volume,
                COALESCE(SUM(s.duration_seconds),0) as duration, COALESCE(SUM(s.distance_m),0) as distance,
                COUNT(DISTINCT l.id) as sessions')
            ->get();
        $exercises = Exercise::withTrashed()->whereIn('id', $rows->pluck('exercise_id'))->get()->keyBy('id');

        return $rows->map(function ($r) use ($exercises) {
            $ex = $exercises->get($r->exercise_id);
            $weighted = $ex?->tracksWeight() ?? false;

            return [
                'exercise' => $ex ? ['id' => $ex->id, 'name' => $ex->name, 'slug' => $ex->slug, 'tracking_type' => $ex->tracking_type] : ['id' => $r->exercise_id],
                'tracks_weight' => $weighted,
                'sessions' => (int) $r->sessions,
                'sets' => (int) $r->sets,
                'reps' => (int) $r->reps,
                'volume_kg' => $weighted ? round((float) $r->volume, 2) : null,
                'duration_seconds' => $weighted ? null : (int) $r->duration,
                'distance_m' => $weighted ? null : round((float) $r->distance, 2),
            ];
        })->sortByDesc(fn ($r) => [$r['volume_kg'] ?? 0, $r['sets']])->values()->all();
    }

    public function byMuscle(Player $player, CarbonImmutable $from, CarbonImmutable $to): array
    {
        $factor = (float) settings('workout.secondary_muscle_volume_factor', 0.5);
        $rows = $this->baseSets($player, $from, $to)
            ->join('exercise_muscle as em', 'em.exercise_id', '=', 's.exercise_id')
            ->whereIn('em.role', ['primary', 'secondary'])
            ->groupBy('em.muscle_group_id', 'em.role')
            ->selectRaw('em.muscle_group_id, em.role, COUNT(*) as sets, COALESCE(SUM(s.volume_kg),0) as volume,
                COALESCE(SUM(s.duration_seconds),0) as duration')
            ->get();

        $muscles = MuscleGroup::withTrashed()->whereIn('id', $rows->pluck('muscle_group_id')->unique())->get()->keyBy('id');
        $out = [];
        foreach ($rows as $r) {
            $f = $r->role === 'primary' ? 1.0 : $factor;
            $id = (int) $r->muscle_group_id;
            $out[$id] ??= ['muscle' => null, 'sets' => 0.0, 'volume_kg' => 0.0, 'duration_seconds' => 0.0, 'primary_sets' => 0, 'secondary_sets' => 0];
            $out[$id]['sets'] += $r->sets * $f;
            $out[$id]['volume_kg'] += (float) $r->volume * $f;
            $out[$id]['duration_seconds'] += (float) $r->duration * $f;
            $out[$id][$r->role === 'primary' ? 'primary_sets' : 'secondary_sets'] += (int) $r->sets;
        }
        foreach ($out as $id => &$row) {
            $m = $muscles->get($id);
            $row['muscle'] = $m ? ['id' => $m->id, 'name' => $m->name, 'slug' => $m->slug, 'region' => $m->region] : ['id' => $id];
            $row['sets'] = round($row['sets'], 1);
            $row['volume_kg'] = round($row['volume_kg'], 2);
            $row['duration_seconds'] = (int) round($row['duration_seconds']);
        }
        unset($row);

        return collect($out)->sortByDesc('volume_kg')->values()->all();
    }

    /** Daily totals (local dates) from stored per-log totals. */
    public function daily(Player $player, CarbonImmutable $from, CarbonImmutable $to): array
    {
        $tz = $this->clock->timezoneFor($player);
        $logs = WorkoutLog::where('player_id', $player->id)->where('status', 'completed')
            ->whereBetween('completed_at', [$from->utc(), $to->utc()])
            ->get(['id', 'completed_at', 'total_volume_kg', 'total_sets', 'total_reps', 'duration_seconds']);

        $days = [];
        for ($d = $from->startOfDay(); $d->lte($to); $d = $d->addDay()) {
            $days[$d->toDateString()] = ['date' => $d->toDateString(), 'workouts' => 0, 'volume_kg' => 0.0, 'sets' => 0, 'reps' => 0, 'duration_seconds' => 0];
            if (count($days) > 400) {
                break;
            }
        }
        foreach ($logs as $log) {
            $key = $log->completed_at->copy()->setTimezone($tz)->toDateString();
            if (! isset($days[$key])) {
                continue;
            }
            $days[$key]['workouts']++;
            $days[$key]['volume_kg'] = round($days[$key]['volume_kg'] + $log->total_volume_kg, 2);
            $days[$key]['sets'] += $log->total_sets;
            $days[$key]['reps'] += $log->total_reps;
            $days[$key]['duration_seconds'] += (int) $log->duration_seconds;
        }

        return array_values($days);
    }

    public function summary(Player $player, CarbonImmutable $from, CarbonImmutable $to, string $group = 'exercise'): array
    {
        $totals = WorkoutLog::where('player_id', $player->id)->where('status', 'completed')
            ->whereBetween('completed_at', [$from->utc(), $to->utc()])
            ->selectRaw('COUNT(*) as workouts, COALESCE(SUM(total_volume_kg),0) as volume, COALESCE(SUM(total_sets),0) as sets,
                COALESCE(SUM(total_reps),0) as reps, COALESCE(SUM(duration_seconds),0) as duration')
            ->first();

        return [
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'group' => $group,
            'totals' => [
                'workouts' => (int) $totals->workouts,
                'volume_kg' => round((float) $totals->volume, 2),
                'sets' => (int) $totals->sets,
                'reps' => (int) $totals->reps,
                'duration_seconds' => (int) $totals->duration,
            ],
            'items' => $group === 'muscle' ? $this->byMuscle($player, $from, $to) : $this->byExercise($player, $from, $to),
            'daily' => $this->daily($player, $from, $to),
        ];
    }
}
