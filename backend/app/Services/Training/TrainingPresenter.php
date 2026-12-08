<?php

namespace App\Services\Training;

use App\Http\Resources\Training\ProgramAssignmentResource;
use App\Http\Resources\Training\ScheduledWorkoutResource;
use App\Http\Resources\Training\WorkoutLogResource;
use App\Http\Resources\Training\WorkoutResource;
use App\Models\Player;
use App\Models\ProgramAssignment;
use App\Models\ScheduledWorkout;
use App\Models\Workout;
use App\Models\WorkoutLog;
use Carbon\CarbonImmutable;

/** Builds the composite player/coach training payloads. */
class TrainingPresenter
{
    public function __construct(
        private TrainingClock $clock,
        private ExerciseHistoryService $history,
        private WorkoutLogService $logs,
        private ComplianceService $compliance,
        private PersonalRecordService $records,
        private ProgramAssignmentService $assignments,
    ) {
    }

    private function cardRelations(): array
    {
        return [
            'workout' => fn ($q) => $q->withCount('exercises'),
            'workout.exercises.exercise' => fn ($q) => $q->withTrashed(),
            'workout.exercises.exercise.primaryMuscles',
            'assignment.program',
            'completedLog',
        ];
    }

    /** Card for today's list: summary + target muscles + active log id. */
    public function card(ScheduledWorkout $s): array
    {
        $base = (new ScheduledWorkoutResource($s))->resolve(request());
        $muscles = collect();
        if ($s->workout && $s->workout->relationLoaded('exercises')) {
            $muscles = $s->workout->exercises->flatMap(fn ($we) => $we->exercise?->primaryMuscles ?? collect())
                ->unique('id')->map(fn ($m) => ['id' => $m->id, 'name' => $m->name, 'slug' => $m->slug])->values();
        }
        $active = WorkoutLog::where('scheduled_workout_id', $s->id)->where('status', 'in_progress')->value('id');

        return $base + ['target_muscles' => $muscles->all(), 'active_log_id' => $active];
    }

    public function today(Player $player): array
    {
        $today = $this->clock->today($player);
        $items = ScheduledWorkout::where('player_id', $player->id)->visible()
            ->whereDate('scheduled_date', $today)
            ->with($this->cardRelations())->orderBy('order')->get();

        $next = null;
        if ($items->isEmpty()) {
            $nextRow = ScheduledWorkout::where('player_id', $player->id)->visible()->where('status', 'scheduled')
                ->whereDate('scheduled_date', '>', $today)->with($this->cardRelations())
                ->orderBy('scheduled_date')->orderBy('order')->first();
            $next = $nextRow ? $this->card($nextRow) : null;
        }

        return [
            'date' => $today,
            'timezone' => $this->clock->timezoneFor($player),
            'workouts' => $items->map(fn ($s) => $this->card($s))->values()->all(),
            'next_upcoming' => $next,
        ];
    }

    public function schedule(Player $player, string $from, string $to): array
    {
        return ScheduledWorkout::where('player_id', $player->id)->visible()
            ->whereBetween('scheduled_date', [$from, $to])
            ->with(['workout' => fn ($q) => $q->withCount('exercises'), 'assignment.program', 'completedLog'])
            ->orderBy('scheduled_date')->orderBy('order')->limit(500)->get()
            ->map(fn ($s) => (new ScheduledWorkoutResource($s))->resolve(request()))->all();
    }

    /** Full prescription for execution. */
    public function scheduledDetail(ScheduledWorkout $s, Player $player): array
    {
        $s->loadMissing(['assignment.program', 'completedLog']);
        $workout = Workout::withTrashed()->with(Workout::nestedRelations())->find($s->workout_id);
        $defaultRest = (int) settings('workout.default_rest_seconds', 90);
        $active = WorkoutLog::where('scheduled_workout_id', $s->id)->where('status', 'in_progress')->first();

        $exercises = $workout ? WorkoutResource::exercises($workout, $defaultRest) : [];
        $byId = $workout ? $workout->exercises->keyBy('id') : collect();
        foreach ($exercises as &$e) {
            $we = $byId->get($e['id']);
            $e['substitution_allowed'] = $we && $we->exercise ? $this->logs->substitutionAllowed($we->exercise, $we->allow_substitution) : false;
            $e['previous_performance'] = $this->history->previousPerformance($player, $e['exercise_id']);
        }
        unset($e);

        return (new ScheduledWorkoutResource($s->setRelation('workout', $workout)))->resolve(request()) + [
            'workout_detail' => $workout ? [
                'id' => $workout->id,
                'name' => $workout->name,
                'description' => $workout->description,
                'notes' => $workout->notes,
                'difficulty' => $workout->difficulty,
                'estimated_duration_minutes' => $workout->estimated_duration_minutes,
                'groups' => WorkoutResource::groups($workout),
                'exercises' => $exercises,
                'target_muscles' => $workout->exercises->flatMap(fn ($we) => $we->exercise?->primaryMuscles ?? collect())
                    ->unique('id')->map(fn ($m) => ['id' => $m->id, 'name' => $m->name, 'slug' => $m->slug])->values()->all(),
            ] : null,
            'settings' => [
                'default_rest_seconds' => $defaultRest,
                'rest_timer_step_seconds' => (int) settings('workout.rest_timer_step_seconds', 15),
                'rest_timer_sound' => (bool) settings('workout.rest_timer_sound', true),
                'allow_rest_override' => (bool) settings('workout.allow_player_rest_override', true),
                'allow_player_substitution' => (bool) settings('workout.allow_player_substitution', false),
            ],
            'active_log' => $active ? ['id' => $active->id, 'started_at' => $active->started_at?->toIso8601String()] : null,
        ];
    }

    /** Coach overview of a player's training. */
    public function overview(Player $player): array
    {
        $today = CarbonImmutable::parse($this->clock->today($player));
        $current = ProgramAssignment::where('player_id', $player->id)->whereIn('status', ['active', 'paused'])
            ->with(['program', 'assigner:id,name'])->orderByDesc('start_date')->get();
        $upcoming = ScheduledWorkout::where('player_id', $player->id)->visible()
            ->whereBetween('scheduled_date', [$today->toDateString(), $today->addDays(6)->toDateString()])
            ->with(['workout' => fn ($q) => $q->withCount('exercises'), 'assignment.program', 'completedLog'])
            ->orderBy('scheduled_date')->orderBy('order')->get();
        $recent = WorkoutLog::where('player_id', $player->id)->where('status', 'completed')
            ->with('workout:id,name')->orderByDesc('completed_at')->limit(5)->get();

        return [
            'player' => ['id' => $player->id, 'name' => $player->user?->name, 'last_activity_at' => $player->last_activity_at?->toIso8601String()],
            'current_assignments' => $current->map(function ($a) {
                $a->setAttribute('progress_stats', $this->assignments->progress($a));

                return (new ProgramAssignmentResource($a))->resolve(request());
            })->values()->all(),
            'upcoming' => ScheduledWorkoutResource::collection($upcoming)->resolve(request()),
            'recent_logs' => WorkoutLogResource::collection($recent)->resolve(request()),
            'compliance' => [
                'last_7_days' => $this->compliance->forPlayer($player, $today->subDays(6)->toDateString(), $today->toDateString()),
                'last_30_days' => $this->compliance->forPlayer($player, $today->subDays(29)->toDateString(), $today->toDateString()),
            ],
            'personal_records' => $this->records->currentBests($player->id)->take(20)
                ->map(fn ($r) => (new \App\Http\Resources\Training\PersonalRecordResource($r))->resolve(request()))->values()->all(),
        ];
    }

    public function summary(Player $player): array
    {
        $tz = $this->clock->timezoneFor($player);
        $now = CarbonImmutable::now($tz);
        $weekStartDay = (int) settings('localization.first_day_of_week', 1);
        $weekStart = $now->startOfWeek($weekStartDay);
        $monthStart = $now->startOfMonth();
        $count = fn (CarbonImmutable $from) => WorkoutLog::where('player_id', $player->id)->where('status', 'completed')
            ->where('completed_at', '>=', $from->utc())->count();
        $volume = fn (CarbonImmutable $from) => round((float) WorkoutLog::where('player_id', $player->id)->where('status', 'completed')
            ->where('completed_at', '>=', $from->utc())->sum('total_volume_kg'), 2);
        $today = $now->toDateString();

        return [
            'timezone' => $tz,
            'workouts_this_week' => $count($weekStart),
            'workouts_this_month' => $count($monthStart),
            'volume_this_week_kg' => $volume($weekStart),
            'volume_this_month_kg' => $volume($monthStart),
            'streak_days' => $this->compliance->streak($player),
            'total_workouts' => WorkoutLog::where('player_id', $player->id)->where('status', 'completed')->count(),
            'personal_records_this_month' => \App\Models\PersonalRecord::where('player_id', $player->id)
                ->where('achieved_at', '>=', $monthStart->utc())->count(),
            'compliance' => [
                'week' => $this->compliance->forPlayer($player, $weekStart->toDateString(), $today),
                'month' => $this->compliance->forPlayer($player, $monthStart->toDateString(), $today),
            ],
        ];
    }
}
