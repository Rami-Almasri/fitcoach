<?php

use App\Http\Controllers\Api\V1\Admin\Cms\IntegrationController;
use App\Http\Controllers\Api\V1\Coach\Cms\AiDraftController;
use Illuminate\Support\Facades\Route;

/* Integrations registry (M13) and AI drafts. */

Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    Route::prefix('admin/integrations')->middleware(['permission:portal.admin', 'permission:integrations.manage'])->group(function () {
        Route::get('/', [IntegrationController::class, 'index']);
        Route::get('{key}', [IntegrationController::class, 'show'])->where('key', '[a-z0-9_]+');
        Route::put('{key}', [IntegrationController::class, 'update'])->where('key', '[a-z0-9_]+');
        Route::post('{key}/test', [IntegrationController::class, 'test'])->where('key', '[a-z0-9_]+')->middleware('throttle:10,1');
        Route::delete('{key}/credentials', [IntegrationController::class, 'disconnect'])->where('key', '[a-z0-9_]+');
    });

    Route::prefix('coach/ai/drafts')->middleware(['permission:portal.coach', 'feature:ai'])->group(function () {
        Route::get('/', [AiDraftController::class, 'index']);
        Route::post('/', [AiDraftController::class, 'store'])->middleware('throttle:20,1');
        Route::get('{draft}', [AiDraftController::class, 'show']);
        Route::post('{draft}/accept', [AiDraftController::class, 'accept']);
        Route::post('{draft}/discard', [AiDraftController::class, 'discard']);
    });
});
