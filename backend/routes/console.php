<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Communication: dispatch announcements whose scheduled_at has passed.
\Illuminate\Support\Facades\Schedule::command('announcements:send-scheduled')->everyMinute()->withoutOverlapping();

// Admin: scheduler heartbeat for Admin → System health.
\Illuminate\Support\Facades\Schedule::command('fitcoach:heartbeat')->everyMinute();

// Training: mark past scheduled workouts as missed (per player/gym timezone).
\Illuminate\Support\Facades\Schedule::command('training:mark-missed')->hourly()->withoutOverlapping();

// Progress: generate due check-ins, mark overdue/missed, send reminders (idempotent; hourly so each gym reminder hour is honoured).
\Illuminate\Support\Facades\Schedule::command('checkins:generate')->hourly()->withoutOverlapping();

// Billing: membership lifecycle (past_due → expired, scheduled cancellations, expiring reminders).
\Illuminate\Support\Facades\Schedule::command('memberships:check')->dailyAt('02:00')->withoutOverlapping();

// Gamification: finalize ended challenges and award points.
\Illuminate\Support\Facades\Schedule::command('challenges:finalize')->hourly()->withoutOverlapping();

// Privacy (CMS module): anonymize accounts past the deletion retention window, purge expired data exports.
\Illuminate\Support\Facades\Schedule::command('privacy:process-deletions')->dailyAt('03:00')->withoutOverlapping();
