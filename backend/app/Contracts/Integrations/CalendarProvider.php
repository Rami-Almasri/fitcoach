<?php

namespace App\Contracts\Integrations;

use App\Models\User;
use Carbon\CarbonInterface;

/** External calendar sync (Google Calendar). NOT IMPLEMENTED yet — see docs/modules/integrations.md. */
interface CalendarProvider
{
    public function key(): string;

    /** Busy intervals for a coach: [['start' => ISO8601, 'end' => ISO8601], ...] */
    public function busySlots(User $user, CarbonInterface $from, CarbonInterface $to): array;

    /** Create or update an external event; returns the external event id. */
    public function upsertEvent(User $user, array $event, ?string $externalId = null): string;

    public function deleteEvent(User $user, string $externalId): void;
}
