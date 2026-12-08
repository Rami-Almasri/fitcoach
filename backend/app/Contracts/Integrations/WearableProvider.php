<?php

namespace App\Contracts\Integrations;

use App\Models\Player;
use Carbon\CarbonInterface;

/**
 * Wearable data source (Garmin, Fitbit, WHOOP, Oura, Apple Health via mobile app).
 * NOT IMPLEMENTED yet — see docs/modules/integrations.md. Implementations should normalise into
 * the progress module's `daily_metrics` rows.
 */
interface WearableProvider
{
    /** Provider key from config/fitcoach_integrations.php (e.g. "fitbit"). */
    public function key(): string;

    /** Whether the player has connected (authorised) this provider. */
    public function isConnected(Player $player): bool;

    /**
     * Daily metrics in the range, one entry per date:
     * [['date' => 'Y-m-d', 'steps' => ?int, 'sleep_minutes' => ?int, 'resting_hr' => ?int, 'hrv_ms' => ?float,
     *   'active_calories' => ?int, 'readiness' => ?int, 'raw' => array], ...]
     *
     * @return array<int, array<string, mixed>>
     */
    public function fetchDailyMetrics(Player $player, CarbonInterface $from, CarbonInterface $to): array;
}
