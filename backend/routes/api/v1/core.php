<?php

use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Controllers\Api\V1\Public\BootstrapController;
use App\Http\Controllers\Api\V1\Shared\MediaController;
use Illuminate\Support\Facades\Route;

// ---- Public ----
Route::get('public/bootstrap', BootstrapController::class);
Route::get('media/private/{media}', [MediaController::class, 'private'])
    ->middleware('signed')->name('media.private');

Route::get('auth/verify-email/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:auth'])->name('verification.verify');

// ---- Auth (guest) ----
Route::prefix('auth')->middleware('throttle:auth')->group(function () {
    Route::post('login', [AuthController::class, 'login']);
    Route::post('register', [AuthController::class, 'register']);
    Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('reset-password', [AuthController::class, 'resetPassword']);
});

// ---- Auth (authenticated) ----
Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('email/resend', [AuthController::class, 'resendVerification'])->middleware('throttle:auth');
        Route::post('profile', [AuthController::class, 'updateProfile']); // POST for multipart avatar
        Route::put('password', [AuthController::class, 'changePassword']);
        Route::get('sessions', [AuthController::class, 'sessions']);
        Route::delete('sessions/{id}', [AuthController::class, 'revokeSession'])->whereNumber('id');
        Route::delete('sessions', [AuthController::class, 'revokeOtherSessions']);
    });

    Route::get('media', [MediaController::class, 'index']);
    Route::post('media', [MediaController::class, 'store'])->middleware('throttle:uploads');
    Route::delete('media/{media}', [MediaController::class, 'destroy']);
});
