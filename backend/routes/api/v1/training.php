<?php

use App\Http\Controllers\Api\V1\Coach\Training\PlayerTrainingController;
use App\Http\Controllers\Api\V1\Coach\Training\ProgramAssignmentController;
use App\Http\Controllers\Api\V1\Coach\Training\ProgramController;
use App\Http\Controllers\Api\V1\Coach\Training\ProgressionSuggestionController;
use App\Http\Controllers\Api\V1\Coach\Training\WorkoutController;
use App\Http\Controllers\Api\V1\Player\Training\TrainingController;
use App\Http\Controllers\Api\V1\Player\Training\TrainingStatsController;
use App\Http\Controllers\Api\V1\Player\Training\WorkoutLogController;
use Illuminate\Support\Facades\Route;

/*
| Training engine (workouts, programs, assignment, scheduling, execution, PRs, analytics).
| Route params are numeric ids resolved inside controllers (tenant-scoped → 404, relationship → 403).
*/

$workoutRoutes = function (bool $templatesOnly) {
    $d = fn ($r) => $templatesOnly ? $r->defaults('templates_only', true) : $r;
    $d(Route::get('', [WorkoutController::class, 'index'])->middleware('permission:workouts.view'));
    $d(Route::post('', [WorkoutController::class, 'store'])->middleware('permission:workouts.create'));
    Route::prefix('{workout}')->whereNumber('workout')->group(function () use ($d) {
        $d(Route::get('', [WorkoutController::class, 'show'])->middleware('permission:workouts.view'));
        $d(Route::put('', [WorkoutController::class, 'update'])->middleware('permission:workouts.update'));
        $d(Route::delete('', [WorkoutController::class, 'destroy'])->middleware('permission:workouts.delete'));
        $d(Route::post('duplicate', [WorkoutController::class, 'duplicate'])->middleware('permission:workouts.create'));
        $d(Route::post('archive', [WorkoutController::class, 'archive'])->middleware('permission:workouts.update'));
        $d(Route::post('restore', [WorkoutController::class, 'restore'])->middleware('permission:workouts.update'));
        $d(Route::post('convert', [WorkoutController::class, 'convert'])->middleware('permission:workouts.create'));
        $d(Route::post('assign', [WorkoutController::class, 'assign'])->middleware('permission:workouts.assign'));
    });
};

$programRoutes = function () {
    Route::get('', [ProgramController::class, 'index'])->middleware('permission:programs.view');
    Route::post('', [ProgramController::class, 'store'])->middleware('permission:programs.create');
    Route::prefix('{program}')->whereNumber('program')->group(function () {
        Route::get('', [ProgramController::class, 'show'])->middleware('permission:programs.view');
        Route::put('', [ProgramController::class, 'update'])->middleware('permission:programs.update');
        Route::delete('', [ProgramController::class, 'destroy'])->middleware('permission:programs.delete');
        Route::post('publish', [ProgramController::class, 'publish'])->middleware('permission:programs.update');
        Route::post('duplicate', [ProgramController::class, 'duplicate'])->middleware('permission:programs.create');
        Route::post('archive', [ProgramController::class, 'archive'])->middleware('permission:programs.update');
        Route::post('restore', [ProgramController::class, 'restore'])->middleware('permission:programs.update');
        Route::post('weeks', [ProgramController::class, 'addWeek'])->middleware('permission:programs.update');
        Route::post('weeks/{week}/copy', [ProgramController::class, 'copyWeek'])->whereNumber('week')->middleware('permission:programs.update');
        Route::post('assign', [ProgramController::class, 'assign'])->middleware('permission:programs.assign');
    });
};

Route::middleware(['auth:sanctum', 'tenant'])->group(function () use ($workoutRoutes, $programRoutes) {
    // ---------------- Admin (templates & programs management) ----------------
    Route::prefix('admin')->middleware('permission:portal.admin')->group(function () use ($workoutRoutes, $programRoutes) {
        Route::prefix('workout-templates')->middleware('feature:training')->group(fn () => $workoutRoutes(true));
        Route::prefix('programs')->middleware('feature:programs')->group($programRoutes);
    });

    // ---------------- Coach ----------------
    Route::prefix('coach')->middleware(['permission:portal.coach', 'feature:training'])->group(function () use ($workoutRoutes, $programRoutes) {
        Route::prefix('workouts')->group(fn () => $workoutRoutes(false));
        Route::prefix('programs')->middleware('feature:programs')->group($programRoutes);

        Route::middleware('permission:programs.assign')->group(function () {
            Route::get('assignments/{assignment}', [ProgramAssignmentController::class, 'show'])->whereNumber('assignment');
            Route::post('assignments/{assignment}/pause', [ProgramAssignmentController::class, 'pause'])->whereNumber('assignment');
            Route::post('assignments/{assignment}/resume', [ProgramAssignmentController::class, 'resume'])->whereNumber('assignment');
            Route::post('assignments/{assignment}/cancel', [ProgramAssignmentController::class, 'cancel'])->whereNumber('assignment');
            Route::post('assignments/{assignment}/replace', [ProgramAssignmentController::class, 'replace'])->whereNumber('assignment');

            Route::get('progression-suggestions', [ProgressionSuggestionController::class, 'index']);
            Route::post('progression-suggestions/{suggestion}/apply', [ProgressionSuggestionController::class, 'apply'])->whereNumber('suggestion');
            Route::post('progression-suggestions/{suggestion}/dismiss', [ProgressionSuggestionController::class, 'dismiss'])->whereNumber('suggestion');
        });
        Route::patch('scheduled-workouts/{scheduled}/reschedule', [ProgramAssignmentController::class, 'reschedule'])
            ->whereNumber('scheduled')->middleware('permission:workouts.assign');

        Route::get('training/compliance', [PlayerTrainingController::class, 'roster'])->middleware('permission:players.view');

        Route::prefix('players/{player}')->whereNumber('player')->middleware('permission:players.view')->group(function () {
            Route::get('training', [PlayerTrainingController::class, 'overview']);
            Route::get('assignments', [ProgramAssignmentController::class, 'forPlayer']);
            Route::get('scheduled-workouts', [ProgramAssignmentController::class, 'schedule']);
            Route::get('workout-logs', [PlayerTrainingController::class, 'logs']);
            Route::get('workout-logs/{log}', [PlayerTrainingController::class, 'log'])->whereNumber('log');
            Route::get('exercises/{exercise}/history', [PlayerTrainingController::class, 'exerciseHistory'])->whereNumber('exercise');
            Route::get('stats/volume', [PlayerTrainingController::class, 'volume']);
            Route::get('stats/compliance', [PlayerTrainingController::class, 'compliance']);
        });
    });

    // ---------------- Player ----------------
    Route::prefix('player')->middleware(['permission:portal.player', 'permission:training.log', 'feature:training'])->group(function () {
        Route::get('today', [TrainingController::class, 'today']);
        Route::get('schedule', [TrainingController::class, 'schedule']);
        Route::get('history', [TrainingController::class, 'history']);
        Route::get('scheduled-workouts/{scheduled}', [TrainingController::class, 'show'])->whereNumber('scheduled');
        Route::post('scheduled-workouts/{scheduled}/skip', [TrainingController::class, 'skip'])->whereNumber('scheduled');

        Route::get('workout-logs', [WorkoutLogController::class, 'index']);
        Route::post('workout-logs', [WorkoutLogController::class, 'start']);
        Route::prefix('workout-logs/{log}')->whereNumber('log')->group(function () {
            Route::get('', [WorkoutLogController::class, 'show']);
            Route::put('sets', [WorkoutLogController::class, 'upsertSet']);
            Route::delete('sets/{set}', [WorkoutLogController::class, 'deleteSet'])->whereNumber('set');
            Route::post('exercises', [WorkoutLogController::class, 'addExercise']);
            Route::post('exercises/{exerciseLog}/skip', [WorkoutLogController::class, 'skip'])->whereNumber('exerciseLog');
            Route::post('exercises/{exerciseLog}/substitute', [WorkoutLogController::class, 'substitute'])->whereNumber('exerciseLog');
            Route::post('complete', [WorkoutLogController::class, 'complete']);
            Route::post('abandon', [WorkoutLogController::class, 'abandon']);
        });

        Route::get('exercises/{exercise}/history', [TrainingStatsController::class, 'exerciseHistory'])->whereNumber('exercise');
        Route::get('personal-records', [TrainingStatsController::class, 'personalRecords']);
        Route::get('stats/volume', [TrainingStatsController::class, 'volume']);
        Route::get('stats/training-summary', [TrainingStatsController::class, 'summary']);
        Route::get('stats/compliance', [TrainingStatsController::class, 'compliance']);
        Route::get('recovery/muscles', [TrainingStatsController::class, 'recovery']);
    });
});
