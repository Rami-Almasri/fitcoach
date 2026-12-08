<?php

use App\Http\Controllers\Api\V1\Admin\BadgeController;
use App\Http\Controllers\Api\V1\Admin\ChallengeController;
use App\Http\Controllers\Api\V1\Admin\LeaderboardConfigController;
use App\Http\Controllers\Api\V1\Admin\LevelController;
use App\Http\Controllers\Api\V1\Admin\PointRuleController;
use App\Http\Controllers\Api\V1\Player\PlayerGamificationController;
use App\Http\Controllers\Api\V1\Shared\LeaderboardController;
use Illuminate\Support\Facades\Route;

/*
| Gamification module (points, XP, levels, badges, challenges, leaderboards).
| Features: `gamification` (points/badges/leaderboards), `challenges` (challenges).
*/

Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    // ---- Admin ----
    Route::prefix('admin')->middleware('permission:portal.admin')->group(function () {
        Route::middleware(['feature:gamification', 'permission:gamification.manage'])->group(function () {
            foreach (['point-rules' => PointRuleController::class, 'levels' => LevelController::class, 'badges' => BadgeController::class, 'leaderboards' => LeaderboardConfigController::class] as $path => $controller) {
                Route::get($path, [$controller, 'index']);
                Route::post($path, [$controller, 'store']);
                Route::get("{$path}/{id}", [$controller, 'show'])->whereNumber('id');
                Route::put("{$path}/{id}", [$controller, 'update'])->whereNumber('id');
                Route::delete("{$path}/{id}", [$controller, 'destroy'])->whereNumber('id');
            }
        });

        Route::middleware(['feature:challenges', 'permission:gamification.manage|challenges.manage'])->group(function () {
            Route::get('challenges', [ChallengeController::class, 'index']);
            Route::post('challenges', [ChallengeController::class, 'store']);
            Route::get('challenges/{id}', [ChallengeController::class, 'show'])->whereNumber('id');
            Route::match(['put', 'post'], 'challenges/{id}', [ChallengeController::class, 'update'])->whereNumber('id');
            Route::delete('challenges/{id}', [ChallengeController::class, 'destroy'])->whereNumber('id');
            Route::post('challenges/{id}/invite', [ChallengeController::class, 'invite'])->whereNumber('id');
            Route::post('challenges/{id}/progress', [ChallengeController::class, 'progress'])->whereNumber('id');
            Route::delete('challenges/{id}/participants/{playerId}', [ChallengeController::class, 'removeParticipant'])->whereNumber(['id', 'playerId']);
            Route::post('challenges/{id}/finalize', [ChallengeController::class, 'finalize'])->whereNumber('id');
        });
    });

    // ---- Coach: own challenges, invite own players ----
    Route::prefix('coach')->middleware(['permission:portal.coach', 'feature:challenges', 'permission:challenges.manage'])->group(function () {
        Route::get('challenges', [ChallengeController::class, 'index']);
        Route::post('challenges', [ChallengeController::class, 'store']);
        Route::get('challenges/{id}', [ChallengeController::class, 'show'])->whereNumber('id');
        Route::match(['put', 'post'], 'challenges/{id}', [ChallengeController::class, 'update'])->whereNumber('id');
        Route::delete('challenges/{id}', [ChallengeController::class, 'destroy'])->whereNumber('id');
        Route::post('challenges/{id}/invite', [ChallengeController::class, 'invite'])->whereNumber('id');
        Route::post('challenges/{id}/progress', [ChallengeController::class, 'progress'])->whereNumber('id');
        Route::post('challenges/{id}/finalize', [ChallengeController::class, 'finalize'])->whereNumber('id');
    });

    // ---- Player ----
    Route::prefix('player')->middleware('permission:portal.player')->group(function () {
        Route::middleware('feature:gamification')->group(function () {
            Route::get('gamification', [PlayerGamificationController::class, 'show']);
            Route::get('gamification/transactions', [PlayerGamificationController::class, 'transactions']);
            Route::put('gamification/privacy', [PlayerGamificationController::class, 'privacy']);
        });
        Route::middleware('feature:challenges')->group(function () {
            Route::get('challenges', [PlayerGamificationController::class, 'challenges']);
            Route::get('challenges/{id}', [PlayerGamificationController::class, 'challenge'])->whereNumber('id');
            Route::post('challenges/{id}/join', [PlayerGamificationController::class, 'join'])->whereNumber('id');
            Route::post('challenges/{id}/leave', [PlayerGamificationController::class, 'leave'])->whereNumber('id');
        });
    });

    // ---- Shared ----
    Route::middleware('feature:gamification')->group(function () {
        Route::get('leaderboards', [LeaderboardController::class, 'index']);
        Route::get('leaderboards/boards', [LeaderboardController::class, 'boards']);
    });
});
