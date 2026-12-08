<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Gamification: points, XP, levels, badges, challenges, leaderboards. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('point_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete(); // NULL = platform default
            $table->string('event_key', 40);   // workout.completed|pr.created|checkin.submitted|habit.logged|challenge.completed|login.daily
            $table->json('name')->nullable();
            $table->integer('points')->default(0);
            $table->integer('xp')->default(0);
            $table->unsignedInteger('daily_cap')->nullable(); // max awards per player per day
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['gym_id', 'event_key']);
        });

        Schema::create('points_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->integer('points')->default(0);
            $table->integer('xp')->default(0);
            $table->string('event_key', 40);
            $table->string('source_type', 40);
            $table->unsignedBigInteger('source_id');
            $table->foreignId('rule_id')->nullable()->constrained('point_rules')->nullOnDelete();
            $table->string('reason')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->nullable()->index();
            // Idempotency: one award per player + source + rule/event.
            $table->unique(['player_id', 'source_type', 'source_id', 'event_key'], 'points_tx_source_unique');
            $table->index(['gym_id', 'player_id', 'created_at']);
        });

        Schema::create('levels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->unsignedInteger('number');
            $table->json('name');
            $table->unsignedInteger('min_xp');
            $table->string('icon', 60)->nullable();
            $table->string('color', 20)->nullable();
            $table->timestamps();
            $table->unique(['gym_id', 'number']);
            $table->index(['gym_id', 'min_xp']);
        });

        Schema::create('badges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('slug', 80);
            $table->json('name');
            $table->json('description')->nullable();
            $table->string('icon', 60)->nullable();
            $table->string('color', 20)->nullable();
            $table->string('tier', 20)->default('bronze');
            $table->json('criteria');           // {metric, operator, value, period}
            $table->unsignedInteger('points_reward')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->boolean('is_secret')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
        });

        Schema::create('player_badges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('badge_id')->constrained()->cascadeOnDelete();
            $table->timestamp('awarded_at')->useCurrent();
            $table->timestamps();
            $table->unique(['player_id', 'badge_id']);
        });

        Schema::create('challenges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('coach_id')->nullable()->constrained()->nullOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->string('cover_image_path')->nullable();
            $table->string('metric', 40);       // metric resolver key or "custom"
            $table->decimal('target_value', 12, 2);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->unsignedInteger('points_reward')->default(0);
            $table->string('visibility', 10)->default('public'); // public|invite
            $table->unsignedInteger('max_participants')->nullable();
            $table->string('status', 16)->default('draft')->index(); // draft|active|completed|cancelled
            $table->timestamp('finalized_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['gym_id', 'status', 'ends_at']);
        });

        Schema::create('challenge_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('challenge_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->decimal('progress', 12, 2)->default(0);
            $table->timestamp('completed_at')->nullable();
            $table->unsignedInteger('rank')->nullable();
            $table->timestamp('joined_at')->nullable();
            $table->timestamp('invited_at')->nullable();
            $table->timestamps();
            $table->unique(['challenge_id', 'player_id']);
            $table->index(['player_id']);
        });

        Schema::create('leaderboards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->string('metric', 40);   // points|xp|workouts|prs|streak
            $table->string('period', 16);   // week|month|all_time
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['leaderboards', 'challenge_participants', 'challenges', 'player_badges', 'badges', 'levels', 'points_transactions', 'point_rules'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
