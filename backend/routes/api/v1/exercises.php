<?php

use App\Http\Controllers\Api\V1\Admin\Library\BodyRegionController;
use App\Http\Controllers\Api\V1\Admin\Library\ExerciseController;
use App\Http\Controllers\Api\V1\Admin\Library\ExerciseMediaController;
use App\Http\Controllers\Api\V1\Admin\Library\LookupController;
use App\Http\Controllers\Api\V1\Admin\Library\MuscleGroupController;
use App\Http\Controllers\Api\V1\Public\Library\PublicExerciseLibraryController as PublicLibrary;
use App\Http\Controllers\Api\V1\Shared\Library\ExerciseLibraryController as Library;
use App\Http\Middleware\ResolvePublicGym;
use Illuminate\Support\Facades\Route;

/*
| Module M03 — Exercise library, anatomy & body map. See docs/modules/exercises.md.
| Updates accept PUT/PATCH and POST (POST allows multipart uploads).
*/

// ---- Public (unauthenticated; tenant from ?gym=slug) ----
Route::prefix('public')->middleware(ResolvePublicGym::class)->group(function () {
    Route::get('exercises', [PublicLibrary::class, 'exercises']);
    Route::get('exercises/{idOrSlug}', [PublicLibrary::class, 'exercise']);
    Route::get('exercise-filters', [PublicLibrary::class, 'filters']);
    Route::get('body-map', [PublicLibrary::class, 'bodyMap']);
    Route::get('body-map/regions/{idOrSlug}/exercises', [PublicLibrary::class, 'regionExercises']);
    Route::get('muscles', [PublicLibrary::class, 'muscles']);
    Route::get('muscles/{idOrSlug}', [PublicLibrary::class, 'muscle']);
    Route::get('muscles/{idOrSlug}/exercises', [PublicLibrary::class, 'muscleExercises']);
    Route::get('equipment', [PublicLibrary::class, 'equipment']);
    Route::get('exercise-categories', [PublicLibrary::class, 'categories']);
});

Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    // ---- Read endpoints (all authenticated portals) ----
    Route::get('exercises', [Library::class, 'exercises']);
    Route::get('exercises/{idOrSlug}', [Library::class, 'exercise']);
    Route::get('exercise-filters', [Library::class, 'filters']);
    Route::get('muscles', [Library::class, 'muscles']);
    Route::get('muscles/{idOrSlug}', [Library::class, 'muscle']);
    Route::get('muscles/{idOrSlug}/exercises', [Library::class, 'muscleExercises']);
    Route::get('body-regions', [Library::class, 'bodyRegions']);
    Route::get('body-map', [Library::class, 'bodyMap']);
    Route::get('body-map/regions/{idOrSlug}/exercises', [Library::class, 'regionExercises']);
    Route::get('equipment', [Library::class, 'equipment']);
    Route::get('exercise-categories', [Library::class, 'categories']);
    Route::get('movement-patterns', [Library::class, 'movementPatterns']);

    // ---- Admin CRUD ----
    Route::prefix('admin')->middleware('permission:portal.admin')->group(function () {
        $lookup = function (string $path, string $controller, string $permission, array $defaults = []) {
            Route::middleware("permission:{$permission}")->group(function () use ($path, $controller, $defaults) {
                $r = [
                    Route::get($path, [$controller, 'index']),
                    Route::post($path, [$controller, 'store']),
                    Route::post("{$path}/reorder", [$controller, 'reorder']),
                    Route::get("{$path}/{id}", [$controller, 'show'])->whereNumber('id'),
                    Route::match(['put', 'patch', 'post'], "{$path}/{id}", [$controller, 'update'])->whereNumber('id'),
                    Route::delete("{$path}/{id}", [$controller, 'destroy'])->whereNumber('id'),
                ];
                if ($controller !== BodyRegionController::class) {
                    $r[] = Route::post("{$path}/{id}/restore", [$controller, 'restore'])->whereNumber('id');
                }
                foreach ($defaults as $key => $value) {
                    foreach ($r as $route) {
                        $route->defaults($key, $value);
                    }
                }
            });
        };

        $lookup('muscle-groups', MuscleGroupController::class, 'muscles.manage');
        $lookup('body-regions', BodyRegionController::class, 'muscles.manage');
        Route::put('body-regions/{id}/muscles', [BodyRegionController::class, 'syncMuscles'])
            ->whereNumber('id')->middleware('permission:muscles.manage');
        $lookup('equipment', LookupController::class, 'equipment.manage', ['library_model' => 'equipment']);
        $lookup('exercise-categories', LookupController::class, 'categories.manage', ['library_model' => 'categories']);
        $lookup('movement-patterns', LookupController::class, 'categories.manage', ['library_model' => 'patterns']);

        // Exercises
        Route::get('exercises', [ExerciseController::class, 'index'])->middleware('permission:exercises.view');
        Route::post('exercises', [ExerciseController::class, 'store'])->middleware('permission:exercises.create');
        Route::prefix('exercises/{exercise}')->whereNumber('exercise')->group(function () {
            Route::get('/', [ExerciseController::class, 'show'])->middleware('permission:exercises.view');
            Route::match(['put', 'patch', 'post'], '/', [ExerciseController::class, 'update'])->middleware('permission:exercises.update');
            Route::delete('/', [ExerciseController::class, 'destroy'])->middleware('permission:exercises.delete');
            Route::post('restore', [ExerciseController::class, 'restore'])->middleware('permission:exercises.delete');
            Route::post('archive', [ExerciseController::class, 'archive'])->middleware('permission:exercises.update');
            Route::post('unarchive', [ExerciseController::class, 'unarchive'])->middleware('permission:exercises.update');
            Route::post('duplicate', [ExerciseController::class, 'duplicate'])->middleware('permission:exercises.create');
            Route::put('relations', [ExerciseController::class, 'syncRelations'])->middleware('permission:exercises.update');

            Route::get('media', [ExerciseMediaController::class, 'index'])->middleware('permission:exercises.view');
            Route::middleware(['permission:exercises.update', 'throttle:uploads'])->group(function () {
                Route::post('media', [ExerciseMediaController::class, 'store']);
                Route::post('media/reorder', [ExerciseMediaController::class, 'reorder']);
                Route::match(['put', 'patch', 'post'], 'media/{media}', [ExerciseMediaController::class, 'update'])->whereNumber('media');
                Route::delete('media/{media}', [ExerciseMediaController::class, 'destroy'])->whereNumber('media');
            });
        });
    });
});
