<?php

namespace App\Services\Progress;

use App\Models\Player;
use App\Models\RecoveryLog;

/**
 * Readiness = weighted average (0-100) of normalized self-reported inputs, weights from
 * setting recovery.readiness_weights. Always an estimate for training guidance — never medical.
 */
class ReadinessService
{
    public function score(?RecoveryLog $log): array
    {
        $components = $log ? $this->components($log) : [];
        $weights = (array) settings()->get('recovery.readiness_weights', ['sleep' => 0.35, 'soreness' => 0.25, 'fatigue' => 0.2, 'stress' => 0.2]);

        $sum = 0.0;
        $wSum = 0.0;
        foreach ($weights as $key => $w) {
            if (isset($components[$key]) && is_numeric($w) && $w > 0) {
                $sum += $components[$key] * $w;
                $wSum += $w;
            }
        }
        $score = $wSum > 0 ? (int) round($sum / $wSum * 100) : null;

        return [
            'score' => $score,
            'band' => $score === null ? null : ($score >= 70 ? 'high' : ($score >= 45 ? 'moderate' : 'low')),
            'components' => array_map(fn ($v) => (int) round($v * 100), $components),
            'is_estimate' => true,
            'disclaimer' => __('progress.readiness_disclaimer'),
        ];
    }

    /** @return array<string, float> each 0..1 (1 = best) */
    public function components(RecoveryLog $log): array
    {
        $c = [];
        $sleep = [];
        if ($log->sleep_hours !== null) {
            $sleep[] = max(0, min(1, $log->sleep_hours / 8));
        }
        if ($log->sleep_quality !== null) {
            $sleep[] = ($log->sleep_quality - 1) / 4;
        }
        if ($sleep) {
            $c['sleep'] = array_sum($sleep) / count($sleep);
        }
        foreach (['soreness', 'fatigue', 'stress'] as $k) {
            if ($log->{$k} !== null) {
                $c[$k] = (5 - $log->{$k}) / 4; // lower is better
            }
        }
        if ($log->mood !== null) {
            $c['mood'] = ($log->mood - 1) / 4;
        }

        return $c;
    }

    public function today(Player $player): array
    {
        $log = RecoveryLog::where('player_id', $player->id)->whereDate('log_date', GymClock::today()->toDateString())->first();

        return ['date' => GymClock::today()->toDateString(), 'logged' => (bool) $log] + $this->score($log);
    }

    /** @return array<int, array> [{date, readiness, sleep_hours, ...}] */
    public function trend(Player $player, int $days): array
    {
        $from = GymClock::today()->subDays($days - 1)->toDateString();

        return RecoveryLog::where('player_id', $player->id)->whereDate('log_date', '>=', $from)->orderBy('log_date')->get()
            ->map(fn (RecoveryLog $l) => [
                'date' => $l->log_date->toDateString(),
                'readiness' => $this->score($l)['score'],
                'sleep_hours' => $l->sleep_hours, 'sleep_quality' => $l->sleep_quality, 'soreness' => $l->soreness,
                'fatigue' => $l->fatigue, 'stress' => $l->stress, 'mood' => $l->mood,
            ])->values()->all();
    }

    public function present(RecoveryLog $l): array
    {
        return [
            'id' => $l->id, 'player_id' => $l->player_id, 'log_date' => $l->log_date->toDateString(),
            'sleep_hours' => $l->sleep_hours, 'sleep_quality' => $l->sleep_quality, 'soreness' => $l->soreness,
            'fatigue' => $l->fatigue, 'stress' => $l->stress, 'mood' => $l->mood, 'notes' => $l->notes,
            'readiness' => $this->score($l),
            'updated_at' => $l->updated_at?->toIso8601String(),
        ];
    }
}
