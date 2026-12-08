<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Training engine — execution logs and personal records.
 * workout_set_logs denormalizes player_id / exercise_id / performed_at for fast exercise-history queries,
 * plus computed volume_kg / estimated_1rm used for PR detection.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workout_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            // FK added by the programs migration (scheduled_workouts is created later).
            $table->unsignedBigInteger('scheduled_workout_id')->nullable();
            $table->foreignId('workout_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->string('status', 16)->default('in_progress'); // in_progress|completed|abandoned
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->decimal('total_volume_kg', 12, 2)->default(0);
            $table->unsignedInteger('total_sets')->default(0);
            $table->unsignedInteger('total_reps')->default(0);
            $table->decimal('rpe_session', 3, 1)->nullable();
            $table->text('notes')->nullable();
            $table->string('idempotency_key', 64);
            $table->timestamp('client_started_at')->nullable();
            $table->timestamp('client_completed_at')->nullable();
            $table->timestamps();

            $table->unique(['player_id', 'idempotency_key']);
            $table->index(['gym_id', 'status']);
            $table->index(['player_id', 'status', 'completed_at']);
            $table->index('scheduled_workout_id');
            $table->index('created_at');
        });

        Schema::create('workout_exercise_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_log_id')->constrained()->cascadeOnDelete();
            $table->foreignId('exercise_id')->constrained()->restrictOnDelete();
            $table->foreignId('workout_exercise_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('substituted_from_exercise_id')->nullable()->constrained('exercises')->nullOnDelete();
            $table->unsignedSmallInteger('order')->default(0);
            $table->boolean('skipped')->default(false);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['workout_log_id', 'order']);
            $table->index('exercise_id');
        });

        Schema::create('workout_set_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exercise_log_id')->constrained('workout_exercise_logs')->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();     // denormalized
            $table->foreignId('exercise_id')->constrained()->restrictOnDelete();  // denormalized
            $table->unsignedSmallInteger('set_number');
            $table->string('set_type', 16)->default('working');
            $table->unsignedSmallInteger('reps')->nullable();
            $table->decimal('weight_kg', 7, 2)->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->decimal('distance_m', 10, 2)->nullable();
            $table->decimal('rpe', 3, 1)->nullable();
            $table->unsignedTinyInteger('rir')->nullable();
            $table->string('notes', 500)->nullable();
            $table->decimal('volume_kg', 10, 2)->default(0);       // weight × reps (non-warmup, weight-tracked)
            $table->decimal('estimated_1rm', 7, 2)->nullable();    // computed with workout.one_rm_formula
            $table->timestamp('completed_at')->nullable();          // client-reported
            $table->timestamp('performed_at')->nullable();          // completed_at ?? server time, for history
            $table->boolean('is_pr')->default(false);
            $table->timestamps();

            $table->unique(['exercise_log_id', 'set_number']);
            $table->index(['player_id', 'exercise_id', 'performed_at']);
        });

        Schema::create('personal_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('exercise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('workout_log_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('workout_set_log_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 24); // max_weight|max_reps|estimated_1rm|max_volume|max_distance|max_duration
            $table->decimal('value', 12, 2);
            $table->string('unit', 8);  // kg | reps | m | s
            $table->unsignedSmallInteger('reps')->nullable();
            $table->decimal('weight_kg', 7, 2)->nullable();
            $table->decimal('previous_value', 12, 2)->nullable();
            $table->timestamp('achieved_at')->useCurrent(); // explicit default: no implicit ON UPDATE on MariaDB
            $table->timestamps();

            // Idempotency guard: one record per (log, exercise, type).
            $table->unique(['workout_log_id', 'exercise_id', 'type'], 'pr_log_exercise_type_unique');
            $table->index(['player_id', 'exercise_id', 'type', 'value']);
            $table->index(['gym_id', 'achieved_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('personal_records');
        Schema::dropIfExists('workout_set_logs');
        Schema::dropIfExists('workout_exercise_logs');
        Schema::dropIfExists('workout_logs');
    }
};
