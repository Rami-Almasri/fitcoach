<?php

namespace App\Services\Progress;

use App\Models\Gym;
use Carbon\CarbonImmutable;

/** Timezone helpers: dates the user sees are gym-local; instants are stored in UTC. */
class GymClock
{
    public static function tz(?Gym $gym = null): string
    {
        $gym ??= tenant()->gym();

        return $gym?->timezone ?: (string) config('app.timezone', 'UTC');
    }

    public static function now(?Gym $gym = null): CarbonImmutable
    {
        return CarbonImmutable::now(self::tz($gym));
    }

    public static function today(?Gym $gym = null): CarbonImmutable
    {
        return self::now($gym)->startOfDay();
    }

    /** Parse a user supplied date (Y-m-d) as a gym-local day. */
    public static function date(?string $value, ?Gym $gym = null): ?CarbonImmutable
    {
        return $value ? CarbonImmutable::parse($value, self::tz($gym))->startOfDay() : null;
    }
}
