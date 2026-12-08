<?php

namespace App\Services\Dashboard\Widgets\Admin;

use App\Models\Coach;
use App\Models\Player;
use App\Services\Admin\GymService;
use App\Services\Dashboard\DashboardWidget;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Machine-readable alerts ({level, code, params}); the SPA renders localized text from `code`.
 */
class AlertsWidget implements DashboardWidget
{
    public function __construct(private GymService $gyms)
    {
    }

    public function key(): string
    {
        return 'alerts';
    }

    public function data(): array
    {
        $alerts = [];
        $gym = tenant()->gym();

        if ($gym) {
            if ($gym->status === 'trial' && $gym->trial_ends_at && $gym->trial_ends_at->lte(now()->addDays(7))) {
                $alerts[] = ['level' => 'warning', 'code' => 'gym.trial_ending', 'params' => ['date' => $gym->trial_ends_at->toDateString()]];
            }
            $onboarding = $this->gyms->onboarding($gym);
            if (! $onboarding['is_complete']) {
                $alerts[] = ['level' => 'info', 'code' => 'gym.onboarding_incomplete', 'params' => ['percent' => $onboarding['percent']]];
            }
        }

        $unassigned = Player::query()->whereNull('coach_id')->where('status', 'active')->count();
        if ($unassigned > 0) {
            $alerts[] = ['level' => 'warning', 'code' => 'players.without_coach', 'params' => ['count' => $unassigned]];
        }

        $inactiveDays = (int) settings('alerts.inactive_days', 5);
        $inactive = Player::query()->where('status', 'active')
            ->where(fn ($q) => $q->whereNull('last_activity_at')->orWhere('last_activity_at', '<', now()->subDays($inactiveDays)))
            ->where('created_at', '<', now()->subDays($inactiveDays))
            ->count();
        if ($inactive > 0) {
            $alerts[] = ['level' => 'info', 'code' => 'players.inactive', 'params' => ['count' => $inactive, 'days' => $inactiveDays]];
        }

        $suspendedWithPlayers = Coach::query()->where('status', 'suspended')->has('players')->count();
        if ($suspendedWithPlayers > 0) {
            $alerts[] = ['level' => 'warning', 'code' => 'coaches.suspended_with_players', 'params' => ['count' => $suspendedWithPlayers]];
        }

        if (auth()->user()?->is_super_admin && ! $gym && Schema::hasTable('failed_jobs')) {
            $failed = DB::table('failed_jobs')->where('failed_at', '>=', now()->subDay())->count();
            if ($failed > 0) {
                $alerts[] = ['level' => 'error', 'code' => 'system.failed_jobs', 'params' => ['count' => $failed]];
            }
        }

        return $alerts;
    }
}
