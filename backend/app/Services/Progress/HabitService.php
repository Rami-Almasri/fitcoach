<?php

namespace App\Services\Progress;

use App\Events\HabitLogged;
use App\Models\Habit;
use App\Models\HabitAssignment;
use App\Models\HabitLog;
use App\Models\Player;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class HabitService
{
    public function assign(Habit $habit, Collection $players, array $data, User $actor): Collection
    {
        return DB::transaction(fn () => $players->map(function (Player $p) use ($habit, $data, $actor) {
            $existing = HabitAssignment::where('habit_id', $habit->id)->where('player_id', $p->id)->where('active', true)->first();
            $attrs = [
                'target_override' => $data['target_override'] ?? null,
                'start_date' => $data['start_date'] ?? GymClock::today()->toDateString(),
                'end_date' => $data['end_date'] ?? null,
                'active' => true,
                'assigned_by' => $actor->id,
            ];
            if ($existing) {
                $existing->fill($attrs)->save();

                return $existing;
            }

            return HabitAssignment::create($attrs + ['gym_id' => $p->gym_id, 'habit_id' => $habit->id, 'player_id' => $p->id]);
        }));
    }

    /** Upsert the log for (assignment, date). Idempotent: repeating the same call keeps one row. */
    public function log(HabitAssignment $a, array $data): HabitLog
    {
        $a->loadMissing('habit');
        $date = GymClock::date($data['date'] ?? null) ?? GymClock::today();
        if ($date->gt(GymClock::today()) || ! $a->coversDate($date) || ! $a->active) {
            throw ValidationException::withMessages(['date' => [__('progress.habit_not_scheduled')]]);
        }
        $target = $a->target();
        $value = array_key_exists('value', $data) && $data['value'] !== null ? (float) $data['value'] : null;
        $completed = array_key_exists('completed', $data) && $data['completed'] !== null
            ? (bool) $data['completed']
            : ($value !== null && $target !== null ? $value >= $target : $value !== null && $value > 0);

        $log = DB::transaction(function () use ($a, $date, $value, $completed, $data) {
            $log = HabitLog::where('habit_assignment_id', $a->id)->whereDate('log_date', $date->toDateString())->lockForUpdate()->first()
                ?? new HabitLog(['gym_id' => $a->gym_id, 'habit_assignment_id' => $a->id, 'player_id' => $a->player_id, 'log_date' => $date->toDateString()]);
            $log->fill(['value' => $value, 'completed' => $completed]);
            if (array_key_exists('note', $data)) {
                $log->note = $data['note'];
            }
            $log->save();

            return $log;
        });

        DB::afterCommit(fn () => event(new HabitLogged($log)));

        return $log;
    }

    /** Today's habits for a player with log + progress + streak. */
    public function today(Player $player): array
    {
        $today = GymClock::today();
        $assignments = $this->activeAssignments($player, $today);
        $logs = HabitLog::whereIn('habit_assignment_id', $assignments->pluck('id'))
            ->whereDate('log_date', '>=', $today->subDays(400)->toDateString())
            ->get(['habit_assignment_id', 'log_date', 'value', 'completed', 'note'])
            ->groupBy('habit_assignment_id');

        return $assignments->map(function (HabitAssignment $a) use ($today, $logs) {
            $mine = $logs->get($a->id) ?? collect();
            $todayLog = $mine->first(fn ($l) => $l->log_date->toDateString() === $today->toDateString());
            $target = $a->target();
            $weekly = $a->habit->frequency === 'weekly';
            $value = $weekly
                ? (float) $mine->filter(fn ($l) => $l->log_date->toDateString() >= $today->startOfWeek((int) settings('localization.first_day_of_week', 1))->toDateString())->sum('value')
                : ($todayLog?->value);

            return [
                'assignment_id' => $a->id,
                'habit' => $this->habitArray($a->habit),
                'target' => $target,
                'unit' => $a->habit->unit,
                'scheduled_today' => $a->isScheduledOn($today),
                'log' => $todayLog ? ['date' => $todayLog->log_date->toDateString(), 'value' => $todayLog->value, 'completed' => $todayLog->completed, 'note' => $todayLog->note] : null,
                'completed' => (bool) $todayLog?->completed,
                'progress_percent' => $target ? (int) min(100, round(((float) $value) / $target * 100)) : ($todayLog?->completed ? 100 : 0),
                'streak' => $this->streakFor($a, $mine, $today),
            ];
        })->values()->all();
    }

    /** @return Collection<int, HabitAssignment> */
    public function activeAssignments(Player $player, CarbonImmutable $on): Collection
    {
        return HabitAssignment::where('player_id', $player->id)->where('active', true)
            ->whereDate('start_date', '<=', $on->toDateString())
            ->where(fn ($q) => $q->whereNull('end_date')->orWhereDate('end_date', '>=', $on->toDateString()))
            ->whereHas('habit', fn ($q) => $q->where('is_active', true))
            ->with('habit')->orderBy('id')->get();
    }

    /** History per assignment between from..to with completion rate & streaks. */
    public function history(Player $player, string $from, string $to): array
    {
        $fromD = GymClock::date($from);
        $toD = GymClock::date($to);
        $assignments = HabitAssignment::where('player_id', $player->id)
            ->whereDate('start_date', '<=', $toD->toDateString())
            ->where(fn ($q) => $q->whereNull('end_date')->orWhereDate('end_date', '>=', $fromD->toDateString()))
            ->with('habit')->orderBy('id')->limit(100)->get();
        $logs = HabitLog::whereIn('habit_assignment_id', $assignments->pluck('id'))
            ->whereDate('log_date', '>=', $fromD->subDays(400)->toDateString())
            ->whereDate('log_date', '<=', $toD->toDateString())
            ->get(['habit_assignment_id', 'log_date', 'value', 'completed'])->groupBy('habit_assignment_id');
        $today = GymClock::today();

        return $assignments->map(function (HabitAssignment $a) use ($logs, $fromD, $toD, $today) {
            $mine = $logs->get($a->id) ?? collect();
            $inRange = $mine->filter(fn ($l) => $l->log_date->toDateString() >= $fromD->toDateString() && $l->log_date->toDateString() <= $toD->toDateString())->sortBy('log_date');

            return [
                'assignment_id' => $a->id,
                'habit' => $this->habitArray($a->habit),
                'target' => $a->target(),
                'active' => $a->active,
                'start_date' => $a->start_date->toDateString(),
                'end_date' => $a->end_date?->toDateString(),
                'completion_rate' => $this->completionRate($a, $mine, $fromD, $toD->min($today)),
                'streak' => $this->streakFor($a, $mine, $today),
                'logs' => $inRange->map(fn ($l) => ['date' => $l->log_date->toDateString(), 'value' => $l->value, 'completed' => $l->completed])->values()->all(),
            ];
        })->values()->all();
    }

    /** Percentage of scheduled days (or weeks for weekly habits) completed in the range. */
    public function completionRate(HabitAssignment $a, Collection $logs, CarbonImmutable $from, CarbonImmutable $to): ?int
    {
        $done = $logs->where('completed', true)->map(fn ($l) => $l->log_date->toDateString())->flip();
        $scheduled = 0;
        $completed = 0;
        if ($a->habit->frequency === 'weekly') {
            $weekStart = (int) settings('localization.first_day_of_week', 1);
            for ($w = $from->startOfWeek($weekStart); $w->lte($to); $w = $w->addWeek()) {
                if ($w->endOfWeek($weekStart)->toDateString() < $a->start_date->toDateString()) {
                    continue;
                }
                $scheduled++;
                for ($d = $w; $d->lte($w->endOfWeek($weekStart)); $d = $d->addDay()) {
                    if (isset($done[$d->toDateString()])) {
                        $completed++;
                        break;
                    }
                }
            }
        } else {
            for ($d = $from; $d->lte($to); $d = $d->addDay()) {
                if ($a->isScheduledOn($d)) {
                    $scheduled++;
                    $completed += isset($done[$d->toDateString()]) ? 1 : 0;
                }
            }
        }

        return $scheduled ? (int) round($completed / $scheduled * 100) : null;
    }

    /** @return array{current:int, best:int, unit:string} */
    public function streakFor(HabitAssignment $a, Collection $logs, CarbonImmutable $today): array
    {
        $done = $logs->where('completed', true)->map(fn ($l) => $l->log_date->toDateString())->flip();
        if ($a->habit->frequency === 'weekly') {
            $weekStart = (int) settings('localization.first_day_of_week', 1);
            $weeks = $logs->where('completed', true)->map(fn ($l) => CarbonImmutable::parse($l->log_date->toDateString())->startOfWeek($weekStart)->toDateString())->unique()->values()->all();

            return StreakService::fromPeriods($weeks, $today->startOfWeek($weekStart), 'week') + ['unit' => 'weeks'];
        }
        // Only scheduled days count; unscheduled days neither break nor extend the streak.
        $current = 0;
        $started = false;
        for ($d = $today, $i = 0; $i < 400 && $a->coversDate($d); $d = $d->subDay(), $i++) {
            if (! $a->isScheduledOn($d)) {
                continue;
            }
            if (isset($done[$d->toDateString()])) {
                $current++;
                $started = true;
            } elseif ($d->eq($today) && ! $started) {
                continue; // today still open
            } else {
                break;
            }
        }
        $best = 0;
        $run = 0;
        for ($d = CarbonImmutable::parse($a->start_date->toDateString(), $today->getTimezone()), $i = 0; $d->lte($today) && $i < 800; $d = $d->addDay(), $i++) {
            if (! $a->isScheduledOn($d)) {
                continue;
            }
            if (isset($done[$d->toDateString()])) {
                $best = max($best, ++$run);
            } elseif (! $d->eq($today)) {
                $run = 0;
            }
        }

        return ['current' => $current, 'best' => max($best, $current), 'unit' => 'days'];
    }

    public function habitArray(Habit $h): array
    {
        return [
            'id' => $h->id, 'name' => $h->name, 'description' => $h->description, 'icon' => $h->icon, 'color' => $h->color,
            'frequency' => $h->frequency, 'days' => $h->days, 'target_value' => $h->target_value, 'unit' => $h->unit,
            'metric_key' => $h->metric_key,
        ];
    }
}
