<?php

use App\Http\Controllers\Api\V1\Shared\PrivacyController;
use Illuminate\Support\Facades\Route;

/* Data privacy self-service (M13): exports, account deletion, consents. */

Route::get('privacy/exports/{export}/download', [PrivacyController::class, 'download'])
    ->middleware('signed')->name('privacy.exports.download');

Route::post('privacy/cancel-deletion', [PrivacyController::class, 'cancelDeletion'])->middleware('throttle:auth');

Route::middleware(['auth:sanctum', 'tenant'])->prefix('me')->group(function () {
    Route::post('data-export', [PrivacyController::class, 'requestExport'])->middleware('throttle:5,60');
    Route::get('data-exports', [PrivacyController::class, 'exports']);
    Route::post('delete-account', [PrivacyController::class, 'deleteAccount'])->middleware('throttle:auth');
    Route::get('consents', [PrivacyController::class, 'consents']);
    Route::post('consents', [PrivacyController::class, 'updateConsent']);
});
