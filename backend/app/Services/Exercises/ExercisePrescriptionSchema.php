<?php

namespace App\Services\Exercises;

use App\Models\Exercise;

/**
 * Technical mapping tracking_type → which prescription (coach plans) and log (player records) fields apply.
 * Used by exercise detail responses and by the workout builder / logger.
 *
 * Field keys: sets, reps, weight, rpe, rir, rest_seconds, tempo, duration_seconds, distance_meters, pace, calories.
 */
class ExercisePrescriptionSchema
{
    private const SCHEMA = [
        'weight_reps' => [
            'prescription' => ['sets', 'reps', 'weight', 'rpe', 'rir', 'rest_seconds', 'tempo'],
            'log' => ['reps', 'weight', 'rpe', 'rir'],
            'primary_metric' => 'weight',
        ],
        'reps' => [
            'prescription' => ['sets', 'reps', 'rpe', 'rir', 'rest_seconds', 'tempo'],
            'log' => ['reps', 'rpe', 'rir'],
            'primary_metric' => 'reps',
        ],
        'time' => [
            'prescription' => ['sets', 'duration_seconds', 'rpe', 'rest_seconds'],
            'log' => ['duration_seconds', 'rpe'],
            'primary_metric' => 'duration_seconds',
        ],
        'distance' => [
            'prescription' => ['sets', 'distance_meters', 'rpe', 'rest_seconds'],
            'log' => ['distance_meters', 'duration_seconds', 'rpe'],
            'primary_metric' => 'distance_meters',
        ],
        'distance_time' => [
            'prescription' => ['sets', 'distance_meters', 'duration_seconds', 'pace', 'rpe', 'rest_seconds'],
            'log' => ['distance_meters', 'duration_seconds', 'rpe', 'calories'],
            'primary_metric' => 'distance_meters',
        ],
        'weight_time' => [
            'prescription' => ['sets', 'weight', 'duration_seconds', 'rpe', 'rest_seconds'],
            'log' => ['weight', 'duration_seconds', 'rpe'],
            'primary_metric' => 'duration_seconds',
        ],
    ];

    /** @return array<int,string> */
    public function prescriptionFields(string $trackingType): array
    {
        return $this->definition($trackingType)['prescription'];
    }

    /** @return array<int,string> */
    public function logFields(string $trackingType): array
    {
        return $this->definition($trackingType)['log'];
    }

    public function forExercise(Exercise $exercise): array
    {
        $def = $this->definition($exercise->tracking_type);

        return [
            'tracking_type' => $exercise->tracking_type,
            'prescription_fields' => $def['prescription'],
            'log_fields' => $def['log'],
            'primary_metric' => $def['primary_metric'],
            'tracks_weight' => $exercise->tracksWeight(),
        ];
    }

    /** Full schema for the workout builder: [{value, prescription_fields, log_fields, primary_metric, tracks_weight}] */
    public function all(): array
    {
        return collect(Exercise::TRACKING_TYPES)->map(fn (string $type) => [
            'value' => $type,
            'prescription_fields' => $this->definition($type)['prescription'],
            'log_fields' => $this->definition($type)['log'],
            'primary_metric' => $this->definition($type)['primary_metric'],
            'tracks_weight' => in_array($type, ['weight_reps', 'weight_time'], true),
        ])->values()->all();
    }

    private function definition(?string $type): array
    {
        return self::SCHEMA[$type] ?? self::SCHEMA['weight_reps'];
    }
}
