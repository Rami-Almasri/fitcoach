<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * Records one `user_daily_activity` row per user per (local) day — used for login/activity streaks —
 * and refreshes players.last_activity_at (used by coach "inactive" alerts). Cheap: at most one write
 * per user per day thanks to a cache guard. Never breaks the request.
 *
 * Usage (any module): ->middleware(\App\Http\Middleware\RecordDailyActivity::class) after auth:sanctum + tenant.
 */
class RecordDailyActivity
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $user = $request->user();
        if (! $user || $user->is_super_admin) {
            return $response;
        }

        try {
            $tz = $user->timezone ?: (tenant()->gym()?->timezone ?: config('app.timezone'));
            $date = now($tz)->toDateString();
            if (Cache::add("daily-activity:{$user->id}:{$date}", 1, now()->addHours(26))) {
                DB::table('user_daily_activity')->insertOrIgnore([
                    'user_id' => $user->id, 'date' => $date, 'created_at' => now(),
                ]);
                DB::table('players')->where('user_id', $user->id)->update(['last_activity_at' => now()]);
            }
        } catch (\Throwable $e) {
            report($e);
        }

        return $response;
    }
}
