<?php

namespace App\Services\Training;

/**
 * Which prescription / log fields apply to each exercise tracking_type (technical constants).
 * Fields outside the map are rejected (422) when non-null.
 */
final class TrackingFields
{
    /** Fields allowed on every prescribed set regardless of tracking type. */
    public const COMMON_PRESCRIPTION = ['set_type', 'order', 'rest_seconds', 'tempo', 'notes'];

    public const PRESCRIPTION = [
        'weight_reps' => ['reps', 'min_reps', 'max_reps', 'weight_kg', 'min_weight_kg', 'max_weight_kg', 'percentage_1rm', 'rpe', 'rir'],
        'reps' => ['reps', 'min_reps', 'max_reps', 'rpe'],
        'time' => ['duration_seconds'],
        'distance' => ['distance_m'],
        'distance_time' => ['distance_m', 'duration_seconds'],
        'weight_time' => ['weight_kg', 'min_weight_kg', 'max_weight_kg', 'duration_seconds'],
    ];

    /** All type-dependent prescription fields (union). */
    public const PRESCRIPTION_METRICS = [
        'reps', 'min_reps', 'max_reps', 'weight_kg', 'min_weight_kg', 'max_weight_kg', 'percentage_1rm', 'rpe', 'rir',
        'duration_seconds', 'distance_m',
    ];

    public const COMMON_LOG = ['set_type', 'notes', 'completed_at'];

    public const LOG = [
        'weight_reps' => ['reps', 'weight_kg', 'rpe', 'rir'],
        'reps' => ['reps', 'rpe'],
        'time' => ['duration_seconds'],
        'distance' => ['distance_m'],
        'distance_time' => ['distance_m', 'duration_seconds'],
        'weight_time' => ['weight_kg', 'duration_seconds'],
    ];

    public const LOG_METRICS = ['reps', 'weight_kg', 'rpe', 'rir', 'duration_seconds', 'distance_m'];

    public static function prescriptionFor(string $trackingType): array
    {
        return self::PRESCRIPTION[$trackingType] ?? self::PRESCRIPTION['weight_reps'];
    }

    public static function logFor(string $trackingType): array
    {
        return self::LOG[$trackingType] ?? self::LOG['weight_reps'];
    }

    /**
     * Return metric fields present (non-null) in $values that are not allowed for the tracking type.
     *
     * @return array<int,string>
     */
    public static function disallowed(array $values, string $trackingType, bool $log = false): array
    {
        $metrics = $log ? self::LOG_METRICS : self::PRESCRIPTION_METRICS;
        $allowed = $log ? self::logFor($trackingType) : self::prescriptionFor($trackingType);

        return array_values(array_filter($metrics, fn ($f) => array_key_exists($f, $values)
            && $values[$f] !== null && $values[$f] !== '' && ! in_array($f, $allowed, true)));
    }
}
