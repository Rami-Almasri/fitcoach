<?php

use App\Http\Controllers\Api\V1\Admin\AuditLogController;
use App\Http\Controllers\Api\V1\Admin\CoachController;
use App\Http\Controllers\Api\V1\Admin\CustomFieldController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\ExperienceLevelController;
use App\Http\Controllers\Api\V1\Admin\FeatureController;
use App\Http\Controllers\Api\V1\Admin\GymController;
use App\Http\Controllers\Api\V1\Admin\GymFeatureController;
use App\Http\Controllers\Api\V1\Admin\MyGymController;
use App\Http\Controllers\Api\V1\Admin\PermissionController;
use App\Http\Controllers\Api\V1\Admin\PlayerActivityController;
use App\Http\Controllers\Api\V1\Admin\PlayerController;
use App\Http\Controllers\Api\V1\Admin\PlayerGoalController;
use App\Http\Controllers\Api\V1\Admin\PlayerImportController;
use App\Http\Controllers\Api\V1\Admin\RoleController;
use App\Http\Controllers\Api\V1\Admin\RoleTemplateController;
use App\Http\Controllers\Api\V1\Admin\SettingsController;
use App\Http\Controllers\Api\V1\Admin\SystemHealthController;
use App\Http\Controllers\Api\V1\Admin\TrainingGoalController;
use App\Http\Controllers\Api\V1\Admin\UserController;
use App\Http\Controllers\Api\V1\Shared\LookupOptionsController;
use App\Http\Middleware\Admin\SubstituteTenantBindings;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Support\Facades\Route;

/*
| Admin foundation / people / system administration.
| Route-model binding runs after `tenant` (SubstituteTenantBindings) so other gyms' records → 404.
*/

Route::middleware(['auth:sanctum', 'tenant', SubstituteTenantBindings::class])
    ->withoutMiddleware(SubstituteBindings::class)
    ->group(function () {
        // Select options for any authenticated user of the tenant.
        Route::get('lookups', LookupOptionsController::class);

        Route::prefix('admin')->middleware('permission:portal.admin')->group(function () {
            Route::get('dashboard', DashboardController::class)->middleware('permission:dashboard.admin')->name('admin.dashboard');

            // ---- Platform: gyms, feature catalogue, role templates, system health (super admin) ----
            Route::middleware('can:admin.platform')->group(function () {
                Route::get('gyms', [GymController::class, 'index']);
                Route::post('gyms', [GymController::class, 'store']);
                Route::prefix('gyms/{gym}')->whereNumber('gym')->group(function () {
                    Route::get('/', [GymController::class, 'show']);
                    Route::match(['put', 'patch'], '/', [GymController::class, 'update']);
                    Route::delete('/', [GymController::class, 'destroy']);
                    Route::post('suspend', [GymController::class, 'suspend']);
                    Route::post('activate', [GymController::class, 'activate']);
                    Route::post('media/{type}', [GymController::class, 'uploadMedia'])->whereIn('type', ['logo', 'favicon', 'cover'])->middleware('throttle:uploads');
                    Route::delete('media/{type}', [GymController::class, 'deleteMedia'])->whereIn('type', ['logo', 'favicon', 'cover']);
                    Route::get('features', [GymFeatureController::class, 'show']);
                    Route::put('features', [GymFeatureController::class, 'update']);
                });
                Route::post('gyms/{gym}/restore', [GymController::class, 'restore'])->whereNumber('gym')->withTrashed();

                Route::middleware('permission:features.manage')->group(function () {
                    Route::get('features', [FeatureController::class, 'index']);
                    Route::match(['put', 'patch'], 'features/{feature}', [FeatureController::class, 'update'])->whereNumber('feature');
                });

                Route::prefix('role-templates')->name('admin.role-templates.')->group(function () {
                    Route::get('/', [RoleTemplateController::class, 'index'])->name('index');
                    Route::post('/', [RoleTemplateController::class, 'store'])->name('store');
                    Route::get('{role}', [RoleTemplateController::class, 'show'])->whereNumber('role')->name('show');
                    Route::match(['put', 'patch'], '{role}', [RoleTemplateController::class, 'update'])->whereNumber('role')->name('update');
                    Route::delete('{role}', [RoleTemplateController::class, 'destroy'])->whereNumber('role')->name('destroy');
                    Route::post('{role}/duplicate', [RoleTemplateController::class, 'duplicate'])->whereNumber('role')->name('duplicate');
                });

                Route::get('system/health', SystemHealthController::class)->middleware('permission:system.health');
            });

            // ---- My gym (owner / manager) ----
            Route::prefix('my-gym')->group(function () {
                Route::get('/', [MyGymController::class, 'show'])->middleware('permission:gyms.view');
                Route::match(['put', 'patch'], '/', [MyGymController::class, 'update'])->middleware('permission:gyms.update');
                Route::get('onboarding', [MyGymController::class, 'onboarding'])->middleware('permission:gyms.view');
                Route::post('media/{type}', [MyGymController::class, 'uploadMedia'])->whereIn('type', ['logo', 'favicon', 'cover'])
                    ->middleware(['permission:branding.manage', 'throttle:uploads']);
                Route::delete('media/{type}', [MyGymController::class, 'deleteMedia'])->whereIn('type', ['logo', 'favicon', 'cover'])
                    ->middleware('permission:branding.manage');
            });

            // ---- Coaches ----
            Route::get('coaches', [CoachController::class, 'index'])->middleware('permission:coaches.view');
            Route::post('coaches', [CoachController::class, 'store'])->middleware('permission:coaches.create');
            Route::prefix('coaches/{coach}')->whereNumber('coach')->group(function () {
                Route::get('/', [CoachController::class, 'show'])->middleware('permission:coaches.view');
                Route::get('players', [CoachController::class, 'players'])->middleware('permission:coaches.view');
                Route::match(['put', 'patch'], '/', [CoachController::class, 'update'])->middleware('permission:coaches.update');
                Route::post('avatar', [CoachController::class, 'avatar'])->middleware(['permission:coaches.update', 'throttle:uploads']);
                Route::post('suspend', [CoachController::class, 'suspend'])->middleware('permission:coaches.update');
                Route::post('activate', [CoachController::class, 'activate'])->middleware('permission:coaches.update');
                Route::post('invite', [CoachController::class, 'invite'])->middleware('permission:coaches.update');
                Route::delete('/', [CoachController::class, 'destroy'])->middleware('permission:coaches.delete');
            });
            Route::post('coaches/{coach}/restore', [CoachController::class, 'restore'])->whereNumber('coach')->middleware('permission:coaches.delete');

            // ---- Players ----
            Route::get('players/export', [PlayerController::class, 'export'])->middleware('permission:players.export');
            Route::get('players/import/template', [PlayerImportController::class, 'template'])->middleware('permission:players.import');
            Route::get('players/import/{import}', [PlayerImportController::class, 'status'])->whereUuid('import')->middleware('permission:players.import');
            Route::post('players/import', [PlayerImportController::class, 'store'])->middleware(['permission:players.import', 'throttle:uploads']);
            Route::post('players/bulk', [PlayerController::class, 'bulk']);
            Route::get('players', [PlayerController::class, 'index']);
            Route::post('players', [PlayerController::class, 'store']);
            Route::prefix('players/{player}')->whereNumber('player')->group(function () {
                Route::get('/', [PlayerController::class, 'show']);
                Route::match(['put', 'patch'], '/', [PlayerController::class, 'update']);
                Route::delete('/', [PlayerController::class, 'destroy']);
                Route::post('avatar', [PlayerController::class, 'avatar'])->middleware('throttle:uploads');
                Route::post('suspend', [PlayerController::class, 'suspend']);
                Route::post('activate', [PlayerController::class, 'activate']);
                Route::post('invite', [PlayerController::class, 'invite']);
                Route::put('coach', [PlayerController::class, 'assignCoach']);
                Route::get('activity', PlayerActivityController::class);
                Route::get('goals', [PlayerGoalController::class, 'index']);
                Route::post('goals', [PlayerGoalController::class, 'store']);
                Route::get('goals/{goal}', [PlayerGoalController::class, 'show'])->whereNumber('goal');
                Route::match(['put', 'patch'], 'goals/{goal}', [PlayerGoalController::class, 'update'])->whereNumber('goal');
                Route::delete('goals/{goal}', [PlayerGoalController::class, 'destroy'])->whereNumber('goal');
            });
            Route::post('players/{player}/restore', [PlayerController::class, 'restore'])->whereNumber('player');

            // ---- Users & roles ----
            Route::middleware('permission:users.view')->group(function () {
                Route::get('users', [UserController::class, 'index']);
                Route::get('users/{user}', [UserController::class, 'show'])->whereNumber('user');
            });
            Route::put('users/{user}/roles', [UserController::class, 'updateRoles'])->whereNumber('user');
            Route::post('users/{user}/suspend', [UserController::class, 'suspend'])->whereNumber('user')->middleware('permission:users.update');
            Route::post('users/{user}/activate', [UserController::class, 'activate'])->whereNumber('user')->middleware('permission:users.update');

            Route::middleware('permission:roles.manage')->group(function () {
                Route::get('permissions', PermissionController::class);
                Route::prefix('roles')->name('admin.roles.')->group(function () {
                    Route::get('/', [RoleController::class, 'index'])->name('index');
                    Route::post('/', [RoleController::class, 'store'])->name('store');
                    Route::get('{role}', [RoleController::class, 'show'])->whereNumber('role')->name('show');
                    Route::match(['put', 'patch'], '{role}', [RoleController::class, 'update'])->whereNumber('role')->name('update');
                    Route::delete('{role}', [RoleController::class, 'destroy'])->whereNumber('role')->name('destroy');
                    Route::post('{role}/duplicate', [RoleController::class, 'duplicate'])->whereNumber('role')->name('duplicate');
                });
            });

            // ---- Settings ----
            Route::middleware('permission:settings.manage')->group(function () {
                Route::get('settings', [SettingsController::class, 'index']);
                Route::put('settings', [SettingsController::class, 'update']);
                Route::post('settings/reset', [SettingsController::class, 'reset']);
            });

            // ---- Lookups (shared library) ----
            Route::middleware('permission:lookups.manage')->group(function () {
                foreach (['experience-levels' => ExperienceLevelController::class, 'training-goals' => TrainingGoalController::class] as $path => $controller) {
                    Route::name("admin.{$path}.")->group(function () use ($path, $controller) {
                        Route::get($path, [$controller, 'index'])->name('index');
                        Route::post($path, [$controller, 'store'])->name('store');
                        Route::post("{$path}/reorder", [$controller, 'reorder'])->name('reorder');
                        Route::get("{$path}/{id}", [$controller, 'show'])->whereNumber('id')->name('show');
                        Route::match(['put', 'patch'], "{$path}/{id}", [$controller, 'update'])->whereNumber('id')->name('update');
                        Route::delete("{$path}/{id}", [$controller, 'destroy'])->whereNumber('id')->name('destroy');
                        Route::post("{$path}/{id}/restore", [$controller, 'restore'])->whereNumber('id')->name('restore');
                    });
                }
            });

            // ---- Custom fields ----
            Route::middleware('permission:custom_fields.manage')->group(function () {
                Route::get('custom-fields', [CustomFieldController::class, 'index']);
                Route::post('custom-fields', [CustomFieldController::class, 'store']);
                Route::post('custom-fields/reorder', [CustomFieldController::class, 'reorder']);
                Route::get('custom-fields/{customField}', [CustomFieldController::class, 'show'])->whereNumber('customField');
                Route::match(['put', 'patch'], 'custom-fields/{customField}', [CustomFieldController::class, 'update'])->whereNumber('customField');
                Route::delete('custom-fields/{customField}', [CustomFieldController::class, 'destroy'])->whereNumber('customField');
            });
            // Form definitions: anyone in the admin portal who edits players/coaches.
            Route::get('custom-fields/definitions/{entity}', [CustomFieldController::class, 'definitions']);

            // ---- Audit ----
            Route::middleware('permission:audit.view')->group(function () {
                Route::get('audit-logs', [AuditLogController::class, 'index']);
                Route::get('audit-logs/{id}', [AuditLogController::class, 'show'])->whereNumber('id');
            });
        });
    });
