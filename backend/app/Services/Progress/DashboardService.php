<?php

namespace App\Services\Progress;

use App\Enums\AppointmentStatus;
use App\Http\Resources\Progress\AppointmentResource;
use App\Http\Resources\Progress\CheckInResource;
use App\Models\Appointment;
use App\Models\CheckIn;
use App\Models\Coach;
use App\Models\HabitLog;
use App\Models\Player;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Coach & player dashboards. Every section is computed independently and returns null on failure
 * (or when its module is absent), so the endpoint never fails because another module is missing.
 */
class DashboardService
{
    public function __construct(
        private CoachAlertService $alerts,
        private HabitService $habits,
        private StreakService $streaks,
        private ReadinessService $readiness,
        private MeasurementService $measurements,
    ) {
    }

    public function coach(User $user, Request $request): array
    {
        $coach = PlayerAccess::loadRelation($user, 'coach', Coach::class);
        $players = PlayerAccess::coachedQuery($user);
        $ids = fn () => (clone $players)->limit(2000)->pluck('id')->all();
        $tz = GymClock::tz();
        $today = GymClock::today();
        $weekStart = $today->startOfWeek((int) settings('localization.first_day_of_week', 1));

        return [
            'players' => $this->guard('players', fn () => [
                'total' => (clone $players)->count(),
                'active' => (clone $players)->where('status', 'active')->count(),
                'active_last_7_days' => (clone $players)->where('last_activity_at', '>=', now()->subDays(7))->count(),
            ]),
            'workouts_today' => $this->guard('workouts_today', function () use ($ids, $today) {
                if (! Schema::hasTable('scheduled_workouts')) {
                    return null;
                }
                $rows = DB::table('scheduled_workouts')->whereIn('player_id', $ids())->whereDate('scheduled_date', $today->toDateString())
                    ->where('status', '!=', 'cancelled')->selectRaw('status, COUNT(*) as c')->groupBy('status')->pluck('c', 'status');

                return ['scheduled' => (int) $rows->sum(), 'completed' => (int) ($rows['completed'] ?? 0) + (int) ($rows['partial'] ?? 0)];
            }),
            'missed_this_week' => $this->guard('missed_this_week', function () use ($ids, $weekStart, $today) {
                if (! Schema::hasTable('scheduled_workouts')) {
                    return null;
                }

                return DB::table('scheduled_workouts')->whereIn('player_id', $ids())
                    ->whereBetween('scheduled_date', [$weekStart->toDateString(), $today->toDateString()])
                    ->where(fn ($q) => $q->whereIn('status', ['missed', 'skipped'])->orWhere(fn ($q) => $q->where('status', 'scheduled')->where('scheduled_date', '<', $today->toDateString())))
                    ->count();
            }),
            'pending_check_ins' => $this->guard('pending_check_ins', fn () => [
                'to_review' => CheckIn::whereIn('player_id', $ids())->where('status', 'submitted')->count(),
                'overdue' => CheckIn::whereIn('player_id', $ids())->where('status', 'overdue')->count(),
            ]),
            'prs_this_week' => $this->guard('prs_this_week', function () use ($ids, $weekStart, $tz) {
                if (! Schema::hasTable('personal_records')) {
                    return null;
                }

                return DB::table('personal_records')->whereIn('player_id', $ids())
                    ->where(Schema::hasColumn('personal_records', 'achieved_at') ? 'achieved_at' : 'created_at', '>=', $weekStart->setTimezone($tz)->utc())->count();
            }),
            'low_compliance_count' => $this->guard('low_compliance_count', fn () => collect($this->alerts->forUser($user))->where('type', 'low_compliance')->count()),
            'recent_messages' => $this->guard('recent_messages', function () use ($user) {
                if (! Schema::hasTable('messages') || ! Schema::hasTable('conversation_participants')) {
                    return null;
                }

                return DB::table('messages as m')
                    ->join('conversation_participants as cp', fn ($j) => $j->on('cp.conversation_id', '=', 'm.conversation_id')->where('cp.user_id', $user->id))
                    ->leftJoin('users as u', 'u.id', '=', 'm.sender_id')
                    ->where('m.gym_id', tenant()->id())->whereNull('m.deleted_at')->where('m.sender_id', '!=', $user->id)
                    ->orderByDesc('m.id')->limit(5)
                    ->get(['m.id', 'm.conversation_id', 'm.body', 'm.created_at', 'u.id as sender_id', 'u.name as sender_name'])
                    ->map(fn ($m) => [
                        'id' => $m->id, 'conversation_id' => $m->conversation_id, 'body' => mb_strimwidth((string) $m->body, 0, 140, '…'),
                        'sender' => ['id' => $m->sender_id, 'name' => $m->sender_name], 'created_at' => (string) $m->created_at,
                    ])->all();
            }),
            'upcoming_appointments' => $this->guard('upcoming_appointments', fn () => AppointmentResource::collection(
                Appointment::where('coach_id', $coach?->id ?? 0)->where('starts_at', '>=', now())->whereIn('status', AppointmentStatus::blocking())
                    ->with(['player.user:id,name,avatar_path', 'type', 'coach.user:id,name'])->orderBy('starts_at')->limit(5)->get()
            )->resolve($request)),
            'alerts' => $this->guard('alerts', function () use ($user) {
                $all = $this->alerts->forUser($user);

                return $this->alerts->summary($all) + ['top' => array_slice($all, 0, 5)];
            }),
            'recent_check_ins' => $this->guard('recent_check_ins', fn () => CheckInResource::collection(
                CheckIn::whereIn('player_id', $ids())->whereIn('status', ['submitted', 'reviewed'])
                    ->with(['player.user:id,name,avatar_path', 'form'])->orderByDesc('submitted_at')->limit(5)->get()
            )->resolve($request)),
        ];
    }

    public function player(User $user, Request $request): array
    {
        $player = PlayerAccess::self($user);
        $today = GymClock::today();
        $weekStart = $today->startOfWeek((int) settings('localization.first_day_of_week', 1));

        return [
            'today_workout' => $this->guard('today_workout', function () use ($player) {
                foreach (['App\\Services\\Training\\TodayWorkoutService', 'App\\Services\\Training\\TrainingPresenter'] as $class) {
                    if (class_exists($class)) {
                        $svc = app($class);
                        foreach (['today', 'forPlayer', 'summary'] as $method) {
                            if (method_exists($svc, $method)) {
                                return $svc->{$method}($player);
                            }
                        }
                    }
                }

                return null;
            }),
            'habits_today' => $this->guard('habits_today', fn () => features()->enabled('habits') ? $this->habits->today($player) : null),
            'streaks' => $this->guard('streaks', fn () => $this->streaks->forPlayer($player, $user)),
            'readiness' => $this->guard('readiness', fn () => features()->enabled('recovery') ? $this->readiness->today($player) : null),
            'latest_measurements' => $this->guard('latest_measurements', fn () => array_slice($this->measurements->summary($player), 0, 6)),
            'pending_check_ins' => $this->guard('pending_check_ins', fn () => features()->enabled('checkins') ? CheckInResource::collection(
                CheckIn::where('player_id', $player->id)->whereIn('status', CheckIn::OPEN)->with('form')->orderBy('due_at')->limit(5)->get()
            )->resolve($request) : null),
            'upcoming_appointments' => $this->guard('upcoming_appointments', fn () => features()->enabled('calendar') ? AppointmentResource::collection(
                Appointment::where('player_id', $player->id)->where('starts_at', '>=', now())->whereIn('status', AppointmentStatus::blocking())
                    ->with(['coach.user:id,name', 'type'])->orderBy('starts_at')->limit(5)->get()
            )->resolve($request) : null),
            'weekly_progress' => $this->guard('weekly_progress', function () use ($player, $weekStart, $today) {
                $workouts = null;
                if (Schema::hasTable('scheduled_workouts')) {
                    $rows = DB::table('scheduled_workouts')->where('player_id', $player->id)
                        ->whereBetween('scheduled_date', [$weekStart->toDateString(), $weekStart->addDays(6)->toDateString()])
                        ->where('status', '!=', 'cancelled')->selectRaw('status, COUNT(*) as c')->groupBy('status')->pluck('c', 'status');
                    $workouts = ['scheduled' => (int) $rows->sum(), 'completed' => (int) ($rows['completed'] ?? 0)];
                } elseif (Schema::hasTable('workout_logs')) {
                    $workouts = ['scheduled' => null, 'completed' => DB::table('workout_logs')->where('player_id', $player->id)
                        ->where('status', 'completed')->where('completed_at', '>=', $weekStart->utc())->count()];
                }
                $habitLogs = HabitLog::where('player_id', $player->id)->whereDate('log_date', '>=', $weekStart->toDateString())->get(['completed']);

                return [
                    'week_start' => $weekStart->toDateString(),
                    'workouts' => $workouts,
                    'habits' => ['logged' => $habitLogs->count(), 'completed' => $habitLogs->where('completed', true)->count()],
                    'check_ins_submitted' => CheckIn::where('player_id', $player->id)->where('submitted_at', '>=', $weekStart->utc())->count(),
                ];
            }),
        ];
    }

    private function guard(string $section, callable $fn): mixed
    {
        try {
            return $fn();
        } catch (\Throwable $e) {
            Log::warning('Dashboard section failed', ['section' => $section, 'error' => $e->getMessage()]);

            return null;
        }
    }
}
