<?php

namespace App\Services\Training;

use App\Models\MuscleGroup;
use App\Models\Player;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Muscle recovery ESTIMATE (not medical advice) from recent training load.
 *
 * For each muscle: recovery window = muscle.recovery_hours ?? setting workout.muscle_recovery_hours.
 * Weighted sets in the window (primary 1.0, secondary = workout.secondary_muscle_volume_factor) scale the window
 * (≥10 sets ×1.25, ≥6 ×1.0, otherwise ×0.8). recovery % = hours since last trained / scaled window.
 * State: fresh (≥100% or untrained in window), recovering (≥50%), fatigued (<50%).
 */
class MuscleRecoveryService
{
    public function forPlayer(Player $player): array
    {
        $default = (int) settings('workout.muscle_recovery_hours', 72);
        $factor = (float) settings('workout.secondary_muscle_volume_factor', 0.5);
        $muscles = MuscleGroup::query()->where('is_active', true)->orderBy('sort_order')->get();
        $maxHours = max($default, (int) $muscles->max('recovery_hours'));
        $now = CarbonImmutable::now();
        $since = $now->subHours($maxHours);

        $rows = DB::table('workout_set_logs as s')
            ->join('workout_exercise_logs as el', 'el.id', '=', 's.exercise_log_id')
            ->join('workout_logs as l', 'l.id', '=', 'el.workout_log_id')
            ->join('exercise_muscle as em', 'em.exercise_id', '=', 's.exercise_id')
            ->where('s.player_id', $player->id)
            ->where('l.status', 'completed')
            ->where('s.set_type', '!=', 'warmup')
            ->where('s.performed_at', '>=', $since)
            ->whereIn('em.role', ['primary', 'secondary'])
            ->get(['em.muscle_group_id', 'em.role', 's.performed_at']);

        $byMuscle = $rows->groupBy('muscle_group_id');
        $items = $muscles->map(function (MuscleGroup $m) use ($byMuscle, $default, $factor, $now) {
            $hours = (int) ($m->recovery_hours ?: $default);
            $windowStart = $now->subHours($hours);
            $sets = collect($byMuscle->get($m->id, []))
                ->filter(fn ($r) => CarbonImmutable::parse($r->performed_at, config('app.timezone'))->gte($windowStart));

            $base = [
                'muscle' => [
                    'id' => $m->id, 'slug' => $m->slug, 'name' => $m->name, 'region' => $m->region,
                    'body_side' => $m->body_side, 'model_identifier' => $m->model_identifier,
                ],
                'recovery_hours' => $hours,
            ];
            if ($sets->isEmpty()) {
                return $base + ['state' => 'fresh', 'recovery_percent' => 100, 'weighted_sets' => 0, 'last_trained_at' => null, 'ready_at' => null];
            }
            $weighted = $sets->sum(fn ($r) => $r->role === 'primary' ? 1.0 : $factor);
            $last = $sets->map(fn ($r) => CarbonImmutable::parse($r->performed_at, config('app.timezone')))->max();
            $scale = $weighted >= 10 ? 1.25 : ($weighted >= 6 ? 1.0 : 0.8);
            $window = $hours * $scale;
            $elapsed = max(0, $last->diffInMinutes($now) / 60);
            $percent = (int) min(100, round($elapsed / $window * 100));

            return $base + [
                'state' => $percent >= 100 ? 'fresh' : ($percent >= 50 ? 'recovering' : 'fatigued'),
                'recovery_percent' => $percent,
                'weighted_sets' => round($weighted, 1),
                'last_trained_at' => $last->toIso8601String(),
                'ready_at' => $last->addMinutes((int) round($window * 60))->toIso8601String(),
            ];
        });

        return [
            'is_estimate' => true,
            'disclaimer_key' => 'training.recovery.disclaimer',
            'disclaimer' => __('training.recovery_disclaimer'),
            'default_recovery_hours' => $default,
            'generated_at' => $now->toIso8601String(),
            'muscles' => $items->values()->all(),
        ];
    }
}
