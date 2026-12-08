<?php

namespace App\Services\Training;

use App\Models\Gym;
use App\Models\Player;
use Carbon\CarbonImmutable;

/**
 * Local-time helpers for training dates. A player's timezone is user.timezone, falling back to the gym's
 * timezone, then the app timezone. scheduled_date values are LOCAL dates of the player.
 */
class TrainingClock
{
    /** @var array<int,string> */
    private array $gymTz = [];

    public function timezoneFor(Player $player): string
    {
        $tz = $player->relationLoaded('user') ? $player->user?->timezone : $player->user()->value('timezone');
        if ($tz && $this->valid($tz)) {
            return $tz;
        }

        return $this->gymTimezone($player->gym_id);
    }

    public function gymTimezone(?int $gymId): string
    {
        if (! $gymId) {
            return config('app.timezone', 'UTC');
        }
        if (! isset($this->gymTz[$gymId])) {
            $tz = Gym::whereKey($gymId)->value('timezone');
            $this->gymTz[$gymId] = $tz && $this->valid($tz) ? $tz : config('app.timezone', 'UTC');
        }

        return $this->gymTz[$gymId];
    }

    public function now(Player $player): CarbonImmutable
    {
        return CarbonImmutable::now($this->timezoneFor($player));
    }

    /** Local "today" (Y-m-d) for the player. */
    public function today(Player $player): string
    {
        return $this->now($player)->toDateString();
    }

    public function valid(string $tz): bool
    {
        return in_array($tz, \DateTimeZone::listIdentifiers(), true);
    }
}
