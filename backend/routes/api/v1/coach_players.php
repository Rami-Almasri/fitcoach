<?php

use App\Http\Controllers\Api\V1\Admin\PlayerActivityController;
use App\Http\Controllers\Api\V1\Admin\PlayerGoalController;
use App\Http\Controllers\Api\V1\Coach\CoachNoteController;
use App\Http\Controllers\Api\V1\Coach\PlayerController;
use App\Http\Middleware\Admin\SubstituteTenantBindings;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Route;

/*
| Coach portal: players (scoped to assigned players unless players.view_all), goals,
| activity timeline and private notes. PlayerPolicy enforces the relationship per record.
*/

Route::middleware(['auth:sanctum', 'tenant', SubstituteTenantBindings::class, 'permission:portal.coach'])
    ->withoutMiddleware(SubstituteBindings::class)
    ->prefix('coach')
    ->group(function () {
        Route::get('players', [PlayerController::class, 'index']);
        Route::post('players', [PlayerController::class, 'store']);
        Route::prefix('players/{player}')->whereNumber('player')->group(function () {
            Route::get('/', [PlayerController::class, 'show']);
            Route::match(['put', 'patch'], '/', [PlayerController::class, 'update']);
            Route::post('avatar', [PlayerController::class, 'avatar'])->middleware('throttle:uploads');
            Route::post('suspend', [PlayerController::class, 'suspend']);
            Route::post('activate', [PlayerController::class, 'activate']);
            Route::put('coach', [PlayerController::class, 'assignCoach']);
            Route::get('activity', PlayerActivityController::class);

            Route::get('goals', [PlayerGoalController::class, 'index']);
            Route::post('goals', [PlayerGoalController::class, 'store']);
            Route::get('goals/{goal}', [PlayerGoalController::class, 'show'])->whereNumber('goal');
            Route::match(['put', 'patch'], 'goals/{goal}', [PlayerGoalController::class, 'update'])->whereNumber('goal');
            Route::delete('goals/{goal}', [PlayerGoalController::class, 'destroy'])->whereNumber('goal');

            Route::middleware('permission:notes.manage')->group(function () {
                Route::get('notes', [CoachNoteController::class, 'index']);
                Route::post('notes', [CoachNoteController::class, 'store']);
                Route::get('notes/{note}', [CoachNoteController::class, 'show'])->whereNumber('note');
                Route::match(['put', 'patch'], 'notes/{note}', [CoachNoteController::class, 'update'])->whereNumber('note');
                Route::delete('notes/{note}', [CoachNoteController::class, 'destroy'])->whereNumber('note');
            });
        });
    });
