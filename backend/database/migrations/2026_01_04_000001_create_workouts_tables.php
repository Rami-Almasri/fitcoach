<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Training engine — workout prescriptions.
 *
 * workouts (templates, coach workouts, program-owned copies, per-player scheduled copies)
 *   → workout_exercise_groups (superset / giant set / circuit / emom / amrap, keyed "A", "B"...)
 *   → workout_exercises (ordered, optional group)
 *     → workout_sets (prescription per set; fields allowed depend on exercise tracking_type)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->json('name');                                  // translatable
            $table->json('description')->nullable();               // translatable
            $table->foreignId('goal_id')->nullable()->constrained('training_goals')->nullOnDelete();
            $table->string('difficulty', 16)->nullable();          // beginner|intermediate|advanced
            $table->unsignedSmallInteger('estimated_duration_minutes')->nullable();
            $table->text('notes')->nullable();                     // coach notes shown to the player
            $table->boolean('is_template')->default(false);
            $table->string('template_category', 64)->nullable();
            $table->string('status', 16)->default('active');       // draft|active|archived
            $table->foreignId('source_workout_id')->nullable()->constrained('workouts')->nullOnDelete();
            // Ownership of copies: program-owned copy (program_id) or per-player scheduled copy (player_id).
            // Library workouts/templates have both NULL. FK for program_id is added by the programs migration.
            $table->unsignedBigInteger('program_id')->nullable();
            $table->foreignId('player_id')->nullable()->constrained('players')->cascadeOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['gym_id', 'is_template', 'status']);
            $table->index(['gym_id', 'created_by']);
            $table->index('program_id');
            $table->index('player_id');
            $table->index('created_at');
        });

        Schema::create('workout_exercise_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_id')->constrained()->cascadeOnDelete();
            $table->string('group_key', 8);                        // "A", "B"...
            $table->string('group_type', 16)->default('superset'); // straight|superset|giant_set|circuit|emom|amrap
            $table->unsignedSmallInteger('order')->default(0);
            $table->unsignedSmallInteger('rounds')->nullable();
            $table->unsignedInteger('time_cap_seconds')->nullable();
            $table->unsignedInteger('emom_interval_seconds')->nullable();
            $table->unsignedInteger('rest_seconds')->nullable();   // rest after a full round
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->unique(['workout_id', 'group_key']);
        });

        Schema::create('workout_exercises', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_id')->constrained()->cascadeOnDelete();
            $table->foreignId('exercise_id')->constrained()->restrictOnDelete();
            $table->foreignId('group_id')->nullable()->constrained('workout_exercise_groups')->nullOnDelete();
            $table->unsignedSmallInteger('order')->default(0);
            $table->text('notes')->nullable();
            $table->text('coach_instructions')->nullable();
            $table->unsignedInteger('rest_seconds')->nullable();   // NULL → setting workout.default_rest_seconds
            $table->boolean('allow_substitution')->nullable();     // NULL → inherit exercise.allow_substitution
            $table->string('tempo', 16)->nullable();               // e.g. 3-1-1-0
            $table->timestamps();
            $table->index(['workout_id', 'order']);
            $table->index('exercise_id');
        });

        Schema::create('workout_sets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_exercise_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('order')->default(0);
            $table->string('set_type', 16)->default('working');    // warmup|working|failure|dropset|amrap|backoff
            $table->unsignedSmallInteger('reps')->nullable();
            $table->unsignedSmallInteger('min_reps')->nullable();
            $table->unsignedSmallInteger('max_reps')->nullable();
            $table->decimal('weight_kg', 7, 2)->nullable();
            $table->decimal('min_weight_kg', 7, 2)->nullable();
            $table->decimal('max_weight_kg', 7, 2)->nullable();
            $table->decimal('percentage_1rm', 5, 2)->nullable();
            $table->decimal('rpe', 3, 1)->nullable();
            $table->unsignedTinyInteger('rir')->nullable();
            $table->unsignedInteger('rest_seconds')->nullable();
            $table->string('tempo', 16)->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->decimal('distance_m', 10, 2)->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();
            $table->index(['workout_exercise_id', 'order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workout_sets');
        Schema::dropIfExists('workout_exercises');
        Schema::dropIfExists('workout_exercise_groups');
        Schema::dropIfExists('workouts');
    }
};
