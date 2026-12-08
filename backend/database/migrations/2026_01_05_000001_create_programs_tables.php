<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Training engine — programs, assignments, schedule, progression suggestions.
 * programs → program_phases → program_weeks → program_days → program_day_workouts (→ program-owned workout copies)
 * program_assignments → scheduled_workouts (each pointing to a per-player workout copy = snapshot)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('programs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->foreignId('goal_id')->nullable()->constrained('training_goals')->nullOnDelete();
            $table->string('difficulty', 16)->nullable();
            $table->unsignedSmallInteger('duration_weeks')->default(0);
            $table->boolean('is_template')->default(false);
            $table->string('status', 16)->default('draft'); // draft|published|archived
            $table->foreignId('cover_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->json('progression_rules')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('source_program_id')->nullable()->constrained('programs')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['gym_id', 'is_template', 'status']);
            $table->index(['gym_id', 'created_by']);
            $table->index('created_at');
        });

        Schema::table('workouts', function (Blueprint $table) {
            $table->foreign('program_id')->references('id')->on('programs')->cascadeOnDelete();
        });

        Schema::create('program_phases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('program_id')->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->unsignedSmallInteger('order')->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['program_id', 'order']);
        });

        Schema::create('program_weeks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('program_id')->constrained()->cascadeOnDelete();
            $table->foreignId('phase_id')->constrained('program_phases')->cascadeOnDelete();
            $table->unsignedSmallInteger('week_number'); // absolute within the program (1..duration_weeks)
            $table->text('notes')->nullable();
            $table->boolean('deload')->default(false);
            $table->timestamps();
            $table->unique(['program_id', 'week_number']);
        });

        Schema::create('program_days', function (Blueprint $table) {
            $table->id();
            $table->foreignId('week_id')->constrained('program_weeks')->cascadeOnDelete();
            $table->unsignedTinyInteger('day_number'); // 1..7 (offset from the week start)
            $table->json('name')->nullable();
            $table->boolean('is_rest_day')->default(false);
            $table->timestamps();
            $table->unique(['week_id', 'day_number']);
        });

        Schema::create('program_day_workouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('day_id')->constrained('program_days')->cascadeOnDelete();
            $table->foreignId('workout_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('order')->default(0);
            $table->timestamps();
            $table->index(['day_id', 'order']);
        });

        Schema::create('program_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('program_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->string('timezone', 64)->nullable();
            $table->string('status', 16)->default('active'); // active|paused|completed|cancelled|replaced
            $table->timestamp('paused_at')->nullable();
            $table->date('paused_on')->nullable();          // local date the pause started (for shifting)
            $table->timestamp('resumed_at')->nullable();
            $table->unsignedSmallInteger('total_paused_days')->default(0);
            $table->foreignId('replaced_by_id')->nullable()->constrained('program_assignments')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['program_id', 'player_id', 'start_date'], 'assignment_idempotency_unique');
            $table->index(['gym_id', 'status']);
            $table->index(['player_id', 'status']);
        });

        Schema::create('scheduled_workouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('program_assignment_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('program_day_id')->nullable()->constrained('program_days')->nullOnDelete();
            $table->foreignId('workout_id')->constrained()->cascadeOnDelete(); // per-player copy
            $table->foreignId('source_workout_id')->nullable()->constrained('workouts')->nullOnDelete();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('scheduled_date');
            $table->unsignedSmallInteger('week_number')->nullable();
            $table->unsignedTinyInteger('day_number')->nullable();
            $table->unsignedSmallInteger('order')->default(0);
            $table->string('status', 16)->default('scheduled'); // scheduled|completed|partial|missed|skipped|cancelled
            $table->foreignId('completed_workout_log_id')->nullable()->constrained('workout_logs')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['player_id', 'scheduled_date']);
            $table->index(['gym_id', 'status', 'scheduled_date']);
            $table->index(['program_assignment_id', 'scheduled_date']);
        });

        Schema::table('workout_logs', function (Blueprint $table) {
            $table->foreign('scheduled_workout_id')->references('id')->on('scheduled_workouts')->nullOnDelete();
        });

        Schema::create('progression_suggestions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('exercise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('scheduled_workout_id')->constrained()->cascadeOnDelete(); // target (next) session
            $table->foreignId('source_workout_log_id')->nullable()->constrained('workout_logs')->nullOnDelete();
            $table->foreignId('program_assignment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('rule', 32);
            $table->decimal('current_weight_kg', 7, 2)->nullable();
            $table->decimal('suggested_weight_kg', 7, 2)->nullable();
            $table->string('reason', 64);       // machine key, e.g. all_sets_hit_max_reps
            $table->json('details')->nullable();
            $table->string('status', 16)->default('pending'); // pending|applied|dismissed
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->unique(['scheduled_workout_id', 'exercise_id'], 'progression_target_unique');
            $table->index(['gym_id', 'status']);
            $table->index(['player_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('progression_suggestions');
        Schema::table('workout_logs', fn (Blueprint $table) => $table->dropForeign(['scheduled_workout_id']));
        Schema::dropIfExists('scheduled_workouts');
        Schema::dropIfExists('program_assignments');
        Schema::dropIfExists('program_day_workouts');
        Schema::dropIfExists('program_days');
        Schema::dropIfExists('program_weeks');
        Schema::dropIfExists('program_phases');
        Schema::table('workouts', fn (Blueprint $table) => $table->dropForeign(['program_id']));
        Schema::dropIfExists('programs');
    }
};
