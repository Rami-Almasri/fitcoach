<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Target history: a new row per change; the active target is the latest effective_from <= date.
        Schema::create('nutrition_targets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('calories')->nullable();
            $table->decimal('protein_g', 7, 1)->nullable();
            $table->decimal('carbs_g', 7, 1)->nullable();
            $table->decimal('fat_g', 7, 1)->nullable();
            $table->unsignedInteger('water_ml')->nullable();
            $table->date('effective_from');
            $table->string('notes', 500)->nullable();
            $table->foreignId('set_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['player_id', 'effective_from']);
            $table->index(['gym_id', 'player_id']);
        });

        Schema::create('meal_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->boolean('is_template')->default(true)->index();
            $table->string('goal', 64)->nullable();
            $table->decimal('total_calories', 9, 2)->default(0);
            $table->decimal('total_protein_g', 8, 2)->default(0);
            $table->decimal('total_carbs_g', 8, 2)->default(0);
            $table->decimal('total_fat_g', 8, 2)->default(0);
            $table->string('status', 16)->default('active')->index(); // draft | active | archived
            $table->timestamps();
            $table->softDeletes();
            $table->index(['gym_id', 'created_at']);
        });

        Schema::create('meal_plan_meals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('meal_plan_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->time('time_of_day')->nullable();
            $table->unsignedSmallInteger('order')->default(0);
            $table->string('notes', 1000)->nullable();
            $table->timestamps();
            $table->index(['meal_plan_id', 'order']);
        });

        Schema::create('meal_plan_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('meal_plan_meal_id')->constrained()->cascadeOnDelete();
            $table->foreignId('food_item_id')->constrained('food_items')->cascadeOnDelete();
            $table->decimal('quantity', 10, 2);
            $table->foreignId('serving_unit_id')->nullable()->constrained('serving_units')->nullOnDelete();
            $table->string('notes', 500)->nullable();
            $table->unsignedSmallInteger('order')->default(0);
            // Computed server-side from the food item (snapshot at save time).
            $table->decimal('calories', 9, 2)->default(0);
            $table->decimal('protein_g', 8, 2)->default(0);
            $table->decimal('carbs_g', 8, 2)->default(0);
            $table->decimal('fat_g', 8, 2)->default(0);
            $table->timestamps();
            $table->index('meal_plan_meal_id');
        });

        Schema::create('meal_plan_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('meal_plan_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
            $table->index(['player_id', 'active']);
            $table->index(['gym_id', 'meal_plan_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('meal_plan_assignments');
        Schema::dropIfExists('meal_plan_items');
        Schema::dropIfExists('meal_plan_meals');
        Schema::dropIfExists('meal_plans');
        Schema::dropIfExists('nutrition_targets');
    }
};
