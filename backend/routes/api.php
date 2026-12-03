<?php

use Illuminate\Support\Facades\Route;

/*
| API v1. Each module registers its routes in its own file under routes/api/v1/*.php
| (loaded alphabetically). Common stacks:
|   Route::middleware(['auth:sanctum', 'tenant'])->...           authenticated + tenant
|   ->prefix('admin')->middleware('permission:portal.admin')    admin portal
|   ->prefix('coach')->middleware('permission:portal.coach')    coach portal
|   ->prefix('player')->middleware('permission:portal.player')  player portal
|   ->middleware('feature:nutrition')                           module toggle
*/

Route::prefix('v1')->middleware('throttle:api')->group(function () {
    foreach (glob(__DIR__.'/api/v1/*.php') as $file) {
        require $file;
    }
});
