<?php

use App\Http\Controllers\Api\V1\Admin\Nutrition\FoodCategoryController;
use App\Http\Controllers\Api\V1\Admin\Nutrition\FoodItemController;
use App\Http\Controllers\Api\V1\Admin\Nutrition\ServingUnitController;
use App\Http\Controllers\Api\V1\Coach\Nutrition\MealPlanController;
use App\Http\Controllers\Api\V1\Coach\Nutrition\PlayerNutritionController;
use App\Http\Controllers\Api\V1\Player\Nutrition\NutritionController;
use App\Http\Controllers\Api\V1\Shared\FoodController;
use Illuminate\Support\Facades\Route;

/*
| Nutrition module (feature `nutrition`). See docs/modules/nutrition.md.
*/

Route::middleware(['auth:sanctum', 'tenant', 'feature:nutrition'])->group(function () {
    // ---- Food lookup (any authenticated tenant user) ----
    Route::get('foods', [FoodController::class, 'index']);
    Route::get('foods/{id}', [FoodController::class, 'show'])->whereNumber('id');
    Route::get('food-categories', [FoodController::class, 'categories']);
    Route::get('serving-units', [FoodController::class, 'units']);

    // ---- Admin food database (foods.manage) ----
    Route::prefix('admin')->middleware('permission:foods.manage')->group(function () {
        Route::get('foods', [FoodItemController::class, 'index']);
        Route::post('foods', [FoodItemController::class, 'store']);
        Route::get('foods/{food}', [FoodItemController::class, 'show'])->whereNumber('food');
        Route::put('foods/{food}', [FoodItemController::class, 'update'])->whereNumber('food');
        Route::delete('foods/{food}', [FoodItemController::class, 'destroy'])->whereNumber('food');
        Route::post('foods/{id}/restore', [FoodItemController::class, 'restore'])->whereNumber('id');

        Route::get('food-categories', [FoodCategoryController::class, 'index']);
        Route::post('food-categories', [FoodCategoryController::class, 'store']);
        Route::get('food-categories/{foodCategory}', [FoodCategoryController::class, 'show'])->whereNumber('foodCategory');
        Route::put('food-categories/{foodCategory}', [FoodCategoryController::class, 'update'])->whereNumber('foodCategory');
        Route::delete('food-categories/{foodCategory}', [FoodCategoryController::class, 'destroy'])->whereNumber('foodCategory');

        Route::get('serving-units', [ServingUnitController::class, 'index']);
        Route::post('serving-units', [ServingUnitController::class, 'store']);
        Route::get('serving-units/{servingUnit}', [ServingUnitController::class, 'show'])->whereNumber('servingUnit');
        Route::put('serving-units/{servingUnit}', [ServingUnitController::class, 'update'])->whereNumber('servingUnit');
        Route::delete('serving-units/{servingUnit}', [ServingUnitController::class, 'destroy'])->whereNumber('servingUnit');
    });

    // ---- Coach: meal plans & player targets (nutrition.manage) ----
    Route::prefix('coach')->middleware('permission:nutrition.manage')->group(function () {
        Route::get('meal-plans', [MealPlanController::class, 'index']);
        Route::post('meal-plans', [MealPlanController::class, 'store']);
        Route::get('meal-plans/{mealPlan}', [MealPlanController::class, 'show'])->whereNumber('mealPlan');
        Route::put('meal-plans/{mealPlan}', [MealPlanController::class, 'update'])->whereNumber('mealPlan');
        Route::delete('meal-plans/{mealPlan}', [MealPlanController::class, 'destroy'])->whereNumber('mealPlan');
        Route::post('meal-plans/{mealPlan}/duplicate', [MealPlanController::class, 'duplicate'])->whereNumber('mealPlan');
        Route::post('meal-plans/{mealPlan}/assign', [MealPlanController::class, 'assign'])->whereNumber('mealPlan');
        Route::get('meal-plans/{mealPlan}/assignments', [MealPlanController::class, 'assignments'])->whereNumber('mealPlan');
        Route::delete('meal-plan-assignments/{id}', [MealPlanController::class, 'unassign'])->whereNumber('id');

        Route::prefix('players/{player}')->whereNumber('player')->group(function () {
            Route::get('nutrition-targets', [PlayerNutritionController::class, 'targets']);
            Route::post('nutrition-targets', [PlayerNutritionController::class, 'storeTarget']);
            Route::get('nutrition/day', [PlayerNutritionController::class, 'day']);
            Route::get('nutrition/summary', [PlayerNutritionController::class, 'summary']);
            Route::get('meal-plans', [PlayerNutritionController::class, 'mealPlans']);
        });
    });

    // ---- Player portal ----
    Route::prefix('player')->middleware('permission:portal.player')->group(function () {
        Route::get('nutrition/today', [NutritionController::class, 'today']);
        Route::get('nutrition/summary', [NutritionController::class, 'summary']);
        Route::get('nutrition/logs', [NutritionController::class, 'logs']);
        Route::post('nutrition/logs', [NutritionController::class, 'storeLog']);
        Route::put('nutrition/logs/{log}', [NutritionController::class, 'updateLog'])->whereNumber('log');
        Route::delete('nutrition/logs/{log}', [NutritionController::class, 'destroyLog'])->whereNumber('log');
        Route::post('nutrition/water', [NutritionController::class, 'storeWater']);
        Route::delete('nutrition/water/{id}', [NutritionController::class, 'destroyWater'])->whereNumber('id');
        Route::get('meal-plans', [NutritionController::class, 'mealPlans']);
    });
});
