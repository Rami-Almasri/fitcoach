<?php

namespace App\Services\Progress;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\AppointmentType;
use App\Models\Coach;
use App\Models\User;
use App\Services\Notifications\NotificationService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AppointmentService
{
    public function __construct(private NotificationService $notifications)
    {
    }

    /**
     * @param  array  $data  coach_id, player_id, appointment_type_id, starts_at, ends_at?, location, notes
     */
    public function create(array $data, User $actor, bool $override = false, bool $byPlayer = false): Appointment
    {
        [$start, $end] = $this->window($data);

        $appointment = DB::transaction(function () use ($data, $actor, $override, $start, $end) {
            $coach = Coach::whereKey($data['coach_id'])->lockForUpdate()->firstOrFail(); // serializes bookings per coach
            $this->ensureSlot($coach, $start, $end, null, $override);

            return Appointment::create([
                'gym_id' => $coach->gym_id,
                'coach_id' => $coach->id,
                'player_id' => $data['player_id'] ?? null,
                'appointment_type_id' => $data['appointment_type_id'] ?? null,
                'starts_at' => $start,
                'ends_at' => $end,
                'location' => $data['location'] ?? null,
                'status' => AppointmentStatus::Scheduled,
                'notes' => $data['notes'] ?? null,
                'created_by' => $actor->id,
            ]);
        });

        $this->notifyParties($appointment, 'appointment.booked', $actor);

        return $appointment;
    }

    public function reschedule(Appointment $appointment, array $data, bool $override = false): Appointment
    {
        if (! $appointment->status->isActive()) {
            throw ValidationException::withMessages(['status' => [__('progress.appointment_invalid_transition')]]);
        }
        $merged = array_merge([
            'starts_at' => $appointment->starts_at->toIso8601String(),
            'appointment_type_id' => $appointment->appointment_type_id,
        ], $data);
        if (! isset($data['ends_at']) && isset($data['starts_at']) && ! isset($data['appointment_type_id'])) {
            $merged['ends_at'] = CarbonImmutable::parse($data['starts_at'])->utc()->addMinutes($appointment->starts_at->diffInMinutes($appointment->ends_at))->toIso8601String();
        } elseif (! isset($data['ends_at']) && ! isset($data['starts_at']) && ! isset($data['appointment_type_id'])) {
            $merged['ends_at'] = $appointment->ends_at->toIso8601String();
        }
        [$start, $end] = $this->window($merged);

        return DB::transaction(function () use ($appointment, $data, $start, $end, $override) {
            $coach = Coach::whereKey($data['coach_id'] ?? $appointment->coach_id)->lockForUpdate()->firstOrFail();
            $this->ensureSlot($coach, $start, $end, $appointment->id, $override);
            $appointment->fill(collect($data)->only(['player_id', 'appointment_type_id', 'location', 'notes'])->all());
            $appointment->coach_id = $coach->id;
            $appointment->starts_at = $start;
            $appointment->ends_at = $end;
            $appointment->save();

            return $appointment;
        });
    }

    public function transition(Appointment $appointment, AppointmentStatus $to, ?string $reason, User $actor): Appointment
    {
        if (! $appointment->status->canTransitionTo($to)) {
            throw ValidationException::withMessages(['status' => [__('progress.appointment_invalid_transition')]]);
        }
        $appointment->status = $to;
        if ($to === AppointmentStatus::Cancelled) {
            $appointment->cancelled_reason = $reason;
        }
        $appointment->save();
        if ($to === AppointmentStatus::Cancelled) {
            $this->notifyParties($appointment, 'appointment.cancelled', $actor);
        }

        return $appointment;
    }

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable} UTC */
    private function window(array $data): array
    {
        $start = CarbonImmutable::parse($data['starts_at'])->utc()->second(0);
        if (! empty($data['ends_at'])) {
            $end = CarbonImmutable::parse($data['ends_at'])->utc()->second(0);
        } else {
            $minutes = ! empty($data['appointment_type_id']) ? (int) (AppointmentType::find($data['appointment_type_id'])?->duration_minutes ?? 60) : 60;
            $end = $start->addMinutes($minutes);
        }
        if ($end->lte($start) || $start->diffInHours($end) > 12) {
            throw ValidationException::withMessages(['ends_at' => [__('validation.after', ['attribute' => 'ends at', 'date' => 'starts at'])]]);
        }

        return [$start, $end];
    }

    public function ensureSlot(Coach $coach, CarbonImmutable $start, CarbonImmutable $end, ?int $ignoreId, bool $override): void
    {
        $overlap = Appointment::where('coach_id', $coach->id)
            ->whereIn('status', AppointmentStatus::blocking())
            ->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))
            ->where('starts_at', '<', $end)->where('ends_at', '>', $start)
            ->exists();
        if ($overlap) {
            throw ValidationException::withMessages(['starts_at' => [__('progress.appointment_overlap')]]);
        }
        if (! $override && ! $this->withinAvailability($coach, $start, $end)) {
            throw ValidationException::withMessages(['starts_at' => [__('progress.appointment_outside_availability')]]);
        }
    }

    /**
     * coaches.availability = {"mon": [["07:00","12:00"], ...], ...} in gym-local time.
     * No availability configured = unrestricted.
     */
    public function withinAvailability(Coach $coach, CarbonImmutable $start, CarbonImmutable $end): bool
    {
        $availability = $coach->availability;
        if (empty($availability) || ! is_array($availability)) {
            return true;
        }
        $tz = GymClock::tz();
        $ls = $start->setTimezone($tz);
        $le = $end->setTimezone($tz);
        if ($ls->toDateString() !== $le->toDateString() && $le->format('H:i') !== '00:00') {
            return false;
        }
        $day = strtolower($ls->format('D')); // mon, tue, ...
        $from = $ls->format('H:i');
        $to = $le->format('H:i') === '00:00' ? '24:00' : $le->format('H:i');
        foreach ((array) ($availability[$day] ?? []) as $slot) {
            if (is_array($slot) && count($slot) >= 2 && $from >= $slot[0] && $to <= $slot[1]) {
                return true;
            }
        }

        return false;
    }

    private function notifyParties(Appointment $a, string $event, User $actor): void
    {
        $a->loadMissing(['coach.user', 'player.user', 'type']);
        $tz = GymClock::tz();
        $vars = [
            'coach_name' => $a->coach?->user?->name,
            'player_name' => $a->player?->user?->name,
            'appointment_type' => $a->type?->name,
            'starts_at' => $a->starts_at->copy()->setTimezone($tz)->format('Y-m-d H:i'),
            'appointment_id' => $a->id,
            'reason' => $a->cancelled_reason,
        ];
        $users = collect([$a->coach?->user, $a->player?->user])->filter()->reject(fn ($u) => $u->id === $actor->id);
        $this->notifications->notify($users, $event, $vars, ['appointment_id' => $a->id]);
    }
}
