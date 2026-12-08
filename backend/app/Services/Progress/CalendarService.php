<?php

namespace App\Services\Progress;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\CheckIn;
use App\Models\ClassBooking;
use App\Models\ClassSession;
use App\Models\Coach;
use App\Models\Player;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Unified calendar feed: appointments, scheduled workouts (programs module), check-ins due and class sessions.
 * Item: {id, type, title, start, end, all_day, color, status, link, meta}. Each source is independently guarded.
 */
class CalendarService
{
    public const MAX_ITEMS = 1000;

    public function forPlayer(Player $player, CarbonImmutable $from, CarbonImmutable $to): array
    {
        return $this->merge([
            fn () => $this->appointments(Appointment::where('player_id', $player->id), $from, $to, 'player'),
            fn () => $this->scheduledWorkouts([$player->id], $from, $to, 'player'),
            fn () => $this->checkIns(CheckIn::where('player_id', $player->id), $from, $to, 'player'),
            fn () => $this->playerClasses($player, $from, $to),
        ]);
    }

    public function forCoach(User $user, CarbonImmutable $from, CarbonImmutable $to): array
    {
        $coach = PlayerAccess::loadRelation($user, 'coach', Coach::class);
        $playerIds = PlayerAccess::coachedQuery($user)->limit(2000)->pluck('id')->all();
        $broad = $user->is_super_admin || $user->can('players.view_all');

        return $this->merge([
            fn () => $this->appointments($broad && ! $coach ? Appointment::query() : Appointment::where('coach_id', $coach?->id ?? 0), $from, $to, 'coach'),
            fn () => $this->scheduledWorkouts($playerIds, $from, $to, 'coach'),
            fn () => $this->checkIns(CheckIn::whereIn('player_id', $playerIds), $from, $to, 'coach'),
            fn () => $this->coachClasses($coach, $from, $to),
        ]);
    }

    /** @param array<int, callable> $sources */
    private function merge(array $sources): array
    {
        $items = collect();
        foreach ($sources as $source) {
            try {
                $items = $items->concat($source());
            } catch (\Throwable $e) {
                Log::warning('Calendar source failed', ['error' => $e->getMessage()]);
            }
        }

        return $items->sortBy('start')->take(self::MAX_ITEMS)->values()->all();
    }

    private function appointments($query, CarbonImmutable $from, CarbonImmutable $to, string $portal): Collection
    {
        if (! features()->enabled('calendar')) {
            return collect();
        }

        return $query->where('starts_at', '<', $to->utc())->where('ends_at', '>', $from->utc())
            ->where('status', '!=', AppointmentStatus::Cancelled->value)
            ->with(['type', 'player.user:id,name', 'coach.user:id,name'])->limit(self::MAX_ITEMS)->get()
            ->map(fn (Appointment $a) => [
                'id' => "appointment:{$a->id}",
                'type' => 'appointment',
                'title' => trim(($a->type?->name ?? '').' · '.($portal === 'coach' ? ($a->player?->user?->name ?? '') : ($a->coach?->user?->name ?? '')), ' ·'),
                'start' => $a->starts_at->toIso8601String(),
                'end' => $a->ends_at->toIso8601String(),
                'all_day' => false,
                'color' => $a->type?->color,
                'status' => $a->status->value,
                'link' => "/{$portal}/appointments/{$a->id}",
                'meta' => ['appointment_id' => $a->id, 'player_id' => $a->player_id, 'coach_id' => $a->coach_id, 'location' => $a->location],
            ]);
    }

    private function scheduledWorkouts(array $playerIds, CarbonImmutable $from, CarbonImmutable $to, string $portal): Collection
    {
        if (! $playerIds || ! Schema::hasTable('scheduled_workouts') || ! Schema::hasColumn('scheduled_workouts', 'scheduled_date')) {
            return collect();
        }
        $hasWorkouts = Schema::hasTable('workouts') && Schema::hasColumn('scheduled_workouts', 'workout_id');
        $q = DB::table('scheduled_workouts as sw')
            ->whereIn('sw.player_id', $playerIds)
            ->whereBetween('sw.scheduled_date', [$from->toDateString(), $to->toDateString()])
            ->when(Schema::hasColumn('scheduled_workouts', 'status'), fn ($q) => $q->where('sw.status', '!=', 'cancelled'))
            ->when(Schema::hasColumn('scheduled_workouts', 'deleted_at'), fn ($q) => $q->whereNull('sw.deleted_at'))
            ->where('sw.gym_id', tenant()->id())
            ->limit(self::MAX_ITEMS);
        if ($hasWorkouts) {
            $q->leftJoin('workouts as w', 'w.id', '=', 'sw.workout_id')->addSelect('w.name as workout_name');
        }
        $locale = app()->getLocale();

        return $q->addSelect(['sw.id', 'sw.player_id', 'sw.scheduled_date'])
            ->when(Schema::hasColumn('scheduled_workouts', 'status'), fn ($q) => $q->addSelect('sw.status'))
            ->get()
            ->map(function ($row) use ($locale, $portal) {
                $name = null;
                if (isset($row->workout_name)) {
                    $decoded = json_decode((string) $row->workout_name, true);
                    $name = is_array($decoded) ? ($decoded[$locale] ?? $decoded['en'] ?? reset($decoded)) : $row->workout_name;
                }
                $date = substr((string) $row->scheduled_date, 0, 10);

                return [
                    'id' => "workout:{$row->id}",
                    'type' => 'workout',
                    'title' => $name ?: 'Workout',
                    'start' => $date,
                    'end' => $date,
                    'all_day' => true,
                    'color' => null,
                    'status' => $row->status ?? 'scheduled',
                    'link' => $portal === 'player' ? "/player/workouts/{$row->id}" : "/coach/players/{$row->player_id}",
                    'meta' => ['scheduled_workout_id' => $row->id, 'player_id' => $row->player_id],
                ];
            });
    }

    private function checkIns($query, CarbonImmutable $from, CarbonImmutable $to, string $portal): Collection
    {
        if (! features()->enabled('checkins')) {
            return collect();
        }

        return $query->whereBetween('due_at', [$from->utc(), $to->utc()])
            ->with(['form', 'player.user:id,name'])->limit(self::MAX_ITEMS)->get()
            ->map(fn (CheckIn $c) => [
                'id' => "check_in:{$c->id}",
                'type' => 'check_in',
                'title' => ($c->form?->name ?? '').($portal === 'coach' ? ' · '.($c->player?->user?->name ?? '') : ''),
                'start' => $c->due_at->toIso8601String(),
                'end' => $c->due_at->toIso8601String(),
                'all_day' => true,
                'color' => null,
                'status' => $c->status,
                'link' => "/{$portal}/check-ins/{$c->id}",
                'meta' => ['check_in_id' => $c->id, 'player_id' => $c->player_id],
            ]);
    }

    private function playerClasses(Player $player, CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        if (! features()->enabled('classes')) {
            return collect();
        }

        return ClassBooking::where('player_id', $player->id)->whereIn('status', ['booked', 'waitlisted', 'attended'])
            ->whereHas('session', fn ($q) => $q->where('starts_at', '<', $to->utc())->where('ends_at', '>', $from->utc()))
            ->with('session.gymClass')->limit(self::MAX_ITEMS)->get()
            ->filter(fn ($b) => $b->session)
            ->map(fn (ClassBooking $b) => $this->sessionItem($b->session, $b->session->status === 'cancelled' ? 'cancelled' : $b->status, '/player/classes'));
    }

    private function coachClasses(?Coach $coach, CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        if (! $coach || ! features()->enabled('classes')) {
            return collect();
        }

        return ClassSession::whereHas('gymClass', fn ($q) => $q->where('coach_id', $coach->id))
            ->where('starts_at', '<', $to->utc())->where('ends_at', '>', $from->utc())
            ->with('gymClass')->limit(self::MAX_ITEMS)->get()
            ->map(fn (ClassSession $s) => $this->sessionItem($s, $s->status, '/coach/classes'));
    }

    private function sessionItem(ClassSession $s, string $status, string $link): array
    {
        return [
            'id' => "class:{$s->id}",
            'type' => 'class',
            'title' => $s->gymClass?->name ?? '',
            'start' => $s->starts_at->toIso8601String(),
            'end' => $s->ends_at->toIso8601String(),
            'all_day' => false,
            'color' => $s->gymClass?->color,
            'status' => $status,
            'link' => $link,
            'meta' => ['class_session_id' => $s->id, 'class_id' => $s->class_id, 'location' => $s->gymClass?->location],
        ];
    }
}
