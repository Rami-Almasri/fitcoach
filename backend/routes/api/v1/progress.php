<?php

/*
| Progress tracking + coach tools module (measurements, photos, goals self-service, check-ins, habits,
| streaks, recovery/readiness, daily metrics, appointments, calendar, gym classes, alerts, dashboards).
| See docs/modules/progress.md.
*/

use App\Http\Controllers\Api\V1\Admin\Progress\AppointmentTypeController;
use App\Http\Controllers\Api\V1\Admin\Progress\GymClassController;
use App\Http\Controllers\Api\V1\Admin\Progress\MeasurementTypeController;
use App\Http\Controllers\Api\V1\Coach\Progress\AppointmentController as CoachAppointmentController;
use App\Http\Controllers\Api\V1\Coach\Progress\CheckInController as CoachCheckInController;
use App\Http\Controllers\Api\V1\Coach\Progress\CheckInFormController;
use App\Http\Controllers\Api\V1\Coach\Progress\HabitController as CoachHabitController;
use App\Http\Controllers\Api\V1\Coach\Progress\PlayerMeasurementController;
use App\Http\Controllers\Api\V1\Coach\Progress\PlayerPhotoController;
use App\Http\Controllers\Api\V1\Coach\Progress\PlayerRecoveryController;
use App\Http\Controllers\Api\V1\Player\Progress\AppointmentController as PlayerAppointmentController;
use App\Http\Controllers\Api\V1\Player\Progress\CheckInController as PlayerCheckInController;
use App\Http\Controllers\Api\V1\Player\Progress\ClassController;
use App\Http\Controllers\Api\V1\Player\Progress\GoalController;
use App\Http\Controllers\Api\V1\Player\Progress\HabitController as PlayerHabitController;
use App\Http\Controllers\Api\V1\Player\Progress\MeasurementController;
use App\Http\Controllers\Api\V1\Player\Progress\ProgressPhotoController;
use App\Http\Controllers\Api\V1\Player\Progress\RecoveryController;
use App\Http\Controllers\Api\V1\Player\Progress\StreakController;
use App\Http\Controllers\Api\V1\Shared\Progress\CalendarController;
use App\Http\Controllers\Api\V1\Shared\Progress\DashboardController;
use App\Http\Controllers\Api\V1\Shared\Progress\LookupController;
use App\Http\Middleware\Progress\SubstituteBindingsAfterTenant;
use App\Http\Middleware\RecordDailyActivity;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'tenant', SubstituteBindingsAfterTenant::class, RecordDailyActivity::class])
    ->withoutMiddleware(SubstituteBindings::class)
    ->group(function () {
    // ---------------- Shared lookups (any portal) ----------------
    Route::get('measurement-types', [LookupController::class, 'measurementTypes']);
    Route::get('appointment-types', [LookupController::class, 'appointmentTypes']);

    // ---------------- Admin ----------------
    Route::prefix('admin')->middleware('permission:portal.admin')->group(function () {
        Route::middleware('permission:lookups.manage')->group(function () {
            Route::post('measurement-types/reorder', [MeasurementTypeController::class, 'reorder']);
            Route::post('measurement-types/{id}/restore', [MeasurementTypeController::class, 'restore'])->whereNumber('id');
            Route::apiResource('measurement-types', MeasurementTypeController::class)->parameters(['measurement-types' => 'measurementType'])->whereNumber('measurementType');
            Route::apiResource('appointment-types', AppointmentTypeController::class)->parameters(['appointment-types' => 'appointmentType'])->whereNumber('appointmentType');
        });

        Route::middleware(['feature:classes', 'permission:classes.manage'])->group(function () {
            Route::get('classes/{class}/sessions', [GymClassController::class, 'sessions'])->whereNumber('class');
            Route::post('classes/{class}/sessions', [GymClassController::class, 'storeSession'])->whereNumber('class');
            Route::post('classes/{class}/sessions/generate', [GymClassController::class, 'generate'])->whereNumber('class');
            Route::apiResource('classes', GymClassController::class)->whereNumber('class');
            Route::patch('class-sessions/{session}', [GymClassController::class, 'updateSession'])->whereNumber('session');
            Route::get('class-sessions/{session}/bookings', [GymClassController::class, 'bookings'])->whereNumber('session');
            Route::patch('class-bookings/{booking}', [GymClassController::class, 'updateBooking'])->whereNumber('booking');
        });
    });

    // ---------------- Coach ----------------
    Route::prefix('coach')->middleware('permission:portal.coach')->group(function () {
        Route::get('dashboard', [DashboardController::class, 'coach']);
        Route::get('alerts', [DashboardController::class, 'alerts'])->middleware('permission:players.view');
        Route::get('calendar', [CalendarController::class, 'coach'])->middleware(['feature:calendar', 'permission:calendar.view']);

        Route::prefix('players/{player}')->whereNumber('player')->group(function () {
            Route::middleware('feature:progress')->group(function () {
                Route::middleware('permission:progress.view')->group(function () {
                    Route::get('measurements/summary', [PlayerMeasurementController::class, 'summary']);
                    Route::get('measurements/series', [PlayerMeasurementController::class, 'series']);
                    Route::get('measurements', [PlayerMeasurementController::class, 'index']);
                    Route::get('streaks', [PlayerRecoveryController::class, 'streaks']);
                });
                Route::middleware('permission:progress.manage')->group(function () {
                    Route::post('measurements', [PlayerMeasurementController::class, 'store']);
                    Route::put('measurements/{measurement}', [PlayerMeasurementController::class, 'update'])->whereNumber('measurement');
                    Route::delete('measurements/{measurement}', [PlayerMeasurementController::class, 'destroy'])->whereNumber('measurement');
                });
                Route::middleware('permission:photos.view')->group(function () {
                    Route::get('progress-photos/compare', [PlayerPhotoController::class, 'compare']);
                    Route::get('progress-photos', [PlayerPhotoController::class, 'index']);
                    Route::get('progress-photos/{photo}', [PlayerPhotoController::class, 'show'])->whereNumber('photo');
                });
            });
            Route::get('habits', [CoachHabitController::class, 'forPlayer'])->middleware(['feature:habits', 'permission:progress.view']);
            Route::middleware(['feature:recovery', 'permission:progress.view'])->group(function () {
                Route::get('recovery', [PlayerRecoveryController::class, 'index']);
                Route::get('recovery/trend', [PlayerRecoveryController::class, 'trend']);
                Route::get('daily-metrics', [PlayerRecoveryController::class, 'metrics']);
            });
        });

        Route::middleware('feature:checkins')->group(function () {
            Route::middleware('permission:checkins.manage')->group(function () {
                Route::post('check-in-forms/{checkInForm}/reorder', [CheckInFormController::class, 'reorder'])->whereNumber('checkInForm');
                Route::post('check-in-forms/{checkInForm}/duplicate', [CheckInFormController::class, 'duplicate'])->whereNumber('checkInForm');
                Route::post('check-in-forms/{checkInForm}/assign', [CheckInFormController::class, 'assign'])->whereNumber('checkInForm');
                Route::get('check-in-forms/{checkInForm}/assignments', [CheckInFormController::class, 'assignments'])->whereNumber('checkInForm');
                Route::delete('check-in-assignments/{assignment}', [CheckInFormController::class, 'unassign'])->whereNumber('assignment');
                Route::apiResource('check-in-forms', CheckInFormController::class)->parameters(['check-in-forms' => 'checkInForm'])->whereNumber('checkInForm');
            });
            Route::middleware('permission:checkins.view')->group(function () {
                Route::get('check-ins', [CoachCheckInController::class, 'index']);
                Route::get('check-ins/{checkIn}', [CoachCheckInController::class, 'show'])->whereNumber('checkIn');
                Route::post('check-ins/{checkIn}/review', [CoachCheckInController::class, 'review'])->whereNumber('checkIn');
            });
        });

        Route::middleware(['feature:habits', 'permission:habits.manage'])->group(function () {
            Route::post('habits/{habit}/assign', [CoachHabitController::class, 'assign'])->whereNumber('habit');
            Route::delete('habit-assignments/{assignment}', [CoachHabitController::class, 'unassign'])->whereNumber('assignment');
            Route::apiResource('habits', CoachHabitController::class)->whereNumber('habit');
        });

        Route::middleware(['feature:calendar', 'permission:appointments.manage'])->group(function () {
            Route::patch('appointments/{appointment}/status', [CoachAppointmentController::class, 'status'])->whereNumber('appointment');
            Route::apiResource('appointments', CoachAppointmentController::class)->whereNumber('appointment');
        });
    });

    // ---------------- Player ----------------
    Route::prefix('player')->middleware('permission:portal.player')->group(function () {
        Route::get('dashboard', [DashboardController::class, 'player']);
        Route::get('streaks', StreakController::class);
        Route::get('calendar', [CalendarController::class, 'player'])->middleware('feature:calendar');

        Route::middleware('feature:progress')->group(function () {
            Route::get('measurements/summary', [MeasurementController::class, 'summary']);
            Route::get('measurements/series', [MeasurementController::class, 'series']);
            Route::apiResource('measurements', MeasurementController::class)->except('show')->whereNumber('measurement');

            Route::get('progress-photos/compare', [ProgressPhotoController::class, 'compare']);
            Route::post('progress-photos', [ProgressPhotoController::class, 'store'])->middleware('throttle:uploads');
            Route::apiResource('progress-photos', ProgressPhotoController::class)->except('store')
                ->parameters(['progress-photos' => 'photo'])->whereNumber('photo');

            Route::post('goals/{goal}/achieve', [GoalController::class, 'achieve'])->whereNumber('goal');
            Route::apiResource('goals', GoalController::class)->whereNumber('goal');
        });

        Route::middleware('feature:checkins')->group(function () {
            Route::get('check-ins', [PlayerCheckInController::class, 'index']);
            Route::get('check-ins/{checkIn}', [PlayerCheckInController::class, 'show'])->whereNumber('checkIn');
            Route::post('check-ins/{checkIn}/submit', [PlayerCheckInController::class, 'submit'])->whereNumber('checkIn')->middleware('throttle:uploads');
        });

        Route::middleware('feature:habits')->group(function () {
            Route::get('habits/today', [PlayerHabitController::class, 'today']);
            Route::get('habits/history', [PlayerHabitController::class, 'history']);
            Route::post('habits/{assignment}/log', [PlayerHabitController::class, 'log'])->whereNumber('assignment');
        });

        Route::middleware('feature:recovery')->group(function () {
            Route::get('recovery/today', [RecoveryController::class, 'today']);
            Route::get('recovery/trend', [RecoveryController::class, 'trend']);
            Route::get('recovery', [RecoveryController::class, 'index']);
            Route::post('recovery', [RecoveryController::class, 'store']);
            Route::put('recovery/{recoveryLog}', [RecoveryController::class, 'update'])->whereNumber('recoveryLog');
            Route::delete('recovery/{recoveryLog}', [RecoveryController::class, 'destroy'])->whereNumber('recoveryLog');
            Route::get('daily-metrics', [RecoveryController::class, 'metrics']);
            Route::post('daily-metrics', [RecoveryController::class, 'storeMetric']);
        });

        Route::middleware('feature:calendar')->group(function () {
            Route::get('appointments', [PlayerAppointmentController::class, 'index']);
            Route::post('appointments', [PlayerAppointmentController::class, 'store']);
            Route::get('appointments/{appointment}', [PlayerAppointmentController::class, 'show'])->whereNumber('appointment');
            Route::post('appointments/{appointment}/cancel', [PlayerAppointmentController::class, 'cancel'])->whereNumber('appointment');
        });

        Route::middleware('feature:classes')->group(function () {
            Route::get('classes/sessions', [ClassController::class, 'sessions']);
            Route::get('classes/bookings', [ClassController::class, 'myBookings']);
            Route::post('classes/sessions/{session}/book', [ClassController::class, 'book'])->whereNumber('session');
            Route::post('classes/sessions/{session}/cancel', [ClassController::class, 'cancel'])->whereNumber('session');
        });
    });
});
