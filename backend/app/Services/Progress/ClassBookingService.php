<?php

namespace App\Services\Progress;

use App\Models\ClassBooking;
use App\Models\ClassSession;
use App\Models\GymClass;
use App\Models\Player;
use App\Services\Notifications\NotificationService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Capacity-safe booking: the session row is locked (SELECT ... FOR UPDATE) for every booking change, so
 * concurrent requests are serialized and a session is never overbooked. Cancelling a confirmed seat promotes
 * the oldest waitlisted booking.
 */
class ClassBookingService
{
    public function __construct(private NotificationService $notifications)
    {
    }

    public function book(ClassSession $session, Player $player): ClassBooking
    {
        $booking = DB::transaction(function () use ($session, $player) {
            /** @var ClassSession $locked */
            $locked = ClassSession::whereKey($session->id)->lockForUpdate()->with('gymClass')->firstOrFail();
            if ($locked->status !== 'scheduled' || $locked->starts_at->lte(now()) || ! $locked->gymClass?->is_active) {
                throw ValidationException::withMessages(['session' => [__('progress.class_session_unavailable')]]);
            }
            $existing = ClassBooking::where('session_id', $locked->id)->where('player_id', $player->id)->first();
            if ($existing && in_array($existing->status, ['booked', 'waitlisted', 'attended'], true)) {
                throw ValidationException::withMessages(['session' => [__('progress.class_already_booked')]]);
            }
            $taken = ClassBooking::where('session_id', $locked->id)->whereIn('status', ['booked', 'attended'])->count();
            $status = $taken < $locked->effectiveCapacity() ? 'booked' : 'waitlisted';

            $booking = $existing ?? new ClassBooking(['gym_id' => $locked->gym_id, 'session_id' => $locked->id, 'player_id' => $player->id]);
            $booking->fill(['status' => $status, 'booked_at' => now(), 'cancelled_at' => null])->save();

            return $booking;
        });

        if ($booking->status === 'booked') {
            $this->notifyBooked($booking);
        }

        return $booking;
    }

    public function cancel(ClassSession $session, Player $player): ClassBooking
    {
        $promoted = null;
        $booking = DB::transaction(function () use ($session, $player, &$promoted) {
            $locked = ClassSession::whereKey($session->id)->lockForUpdate()->with('gymClass')->firstOrFail();
            $booking = ClassBooking::where('session_id', $locked->id)->where('player_id', $player->id)
                ->whereIn('status', ['booked', 'waitlisted'])->first();
            if (! $booking) {
                throw ValidationException::withMessages(['session' => [__('progress.class_not_booked')]]);
            }
            $wasBooked = $booking->status === 'booked';
            $booking->fill(['status' => 'cancelled', 'cancelled_at' => now()])->save();
            if ($wasBooked) {
                $promoted = $this->promote($locked);
            }

            return $booking;
        });
        if ($promoted) {
            $this->notifyBooked($promoted);
        }

        return $booking;
    }

    /** Fill free seats from the waitlist (call inside a transaction holding the session lock). */
    private function promote(ClassSession $locked): ?ClassBooking
    {
        $taken = ClassBooking::where('session_id', $locked->id)->whereIn('status', ['booked', 'attended'])->count();
        if ($taken >= $locked->effectiveCapacity()) {
            return null;
        }
        $next = ClassBooking::where('session_id', $locked->id)->where('status', 'waitlisted')->orderBy('booked_at')->orderBy('id')->first();
        $next?->fill(['status' => 'booked'])->save();

        return $next;
    }

    public function cancelSession(ClassSession $session): ClassSession
    {
        DB::transaction(function () use ($session) {
            $session->forceFill(['status' => 'cancelled'])->save();
            ClassBooking::where('session_id', $session->id)->whereIn('status', ['booked', 'waitlisted'])
                ->update(['status' => 'cancelled', 'cancelled_at' => now()]);
        });

        return $session;
    }

    /**
     * Weekly recurrence: sessions on each weekday (0=Sun..6=Sat) at local time for N weeks from start_date.
     *
     * @return array{created:int, skipped:int}
     */
    public function generate(GymClass $class, array $weekdays, string $time, int $weeks, string $startDate, ?int $capacity = null): array
    {
        $tz = GymClock::tz();
        $start = CarbonImmutable::parse($startDate, $tz)->startOfDay();
        $end = $start->addWeeks($weeks);
        [$h, $m] = array_map('intval', explode(':', $time));
        $created = 0;
        $skipped = 0;

        DB::transaction(function () use ($class, $weekdays, $start, $end, $h, $m, $capacity, &$created, &$skipped) {
            for ($d = $start; $d->lt($end); $d = $d->addDay()) {
                if (! in_array($d->dayOfWeek, $weekdays, true)) {
                    continue;
                }
                $startsAt = $d->setTime($h, $m)->utc();
                $session = ClassSession::firstOrCreate(
                    ['class_id' => $class->id, 'starts_at' => $startsAt],
                    ['gym_id' => $class->gym_id, 'ends_at' => $startsAt->addMinutes($class->duration_minutes), 'capacity' => $capacity, 'status' => 'scheduled']
                );
                $session->wasRecentlyCreated ? $created++ : $skipped++;
            }
        });

        return ['created' => $created, 'skipped' => $skipped];
    }

    private function notifyBooked(ClassBooking $booking): void
    {
        $booking->loadMissing(['player.user', 'session.gymClass']);
        if ($user = $booking->player?->user) {
            $this->notifications->notify($user, 'class.booked', [
                'player_name' => $user->name,
                'class_name' => $booking->session?->gymClass?->name,
                'starts_at' => $booking->session?->starts_at?->copy()->setTimezone(GymClock::tz())->format('Y-m-d H:i'),
            ], ['class_booking_id' => $booking->id]);
        }
    }
}
