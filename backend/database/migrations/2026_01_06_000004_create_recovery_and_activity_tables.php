<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recovery_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->date('log_date');
            $table->decimal('sleep_hours', 4, 2)->nullable();
            $table->unsignedTinyInteger('sleep_quality')->nullable(); // 1-5 (5 = great)
            $table->unsignedTinyInteger('soreness')->nullable();      // 1-5 (5 = very sore)
            $table->unsignedTinyInteger('fatigue')->nullable();       // 1-5 (5 = exhausted)
            $table->unsignedTinyInteger('stress')->nullable();        // 1-5 (5 = very stressed)
            $table->unsignedTinyInteger('mood')->nullable();          // 1-5 (5 = great)
            $table->string('notes', 1000)->nullable();
            $table->timestamps();
            $table->index('gym_id');
            $table->unique(['player_id', 'log_date']);
        });

        // Generic daily metrics (manual now, wearables later).
        Schema::create('daily_metrics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->string('metric', 32); // steps|sleep_minutes|resting_hr|active_minutes|...
            $table->decimal('value', 12, 2);
            $table->string('source', 32)->default('manual'); // manual|integration (or provider key)
            $table->timestamps();
            $table->index('gym_id');
            $table->unique(['player_id', 'date', 'metric', 'source']);
            $table->index(['player_id', 'metric', 'date']);
        });

        // One row per user per active day (login streaks / engagement). Written by RecordDailyActivity middleware.
        Schema::create('user_daily_activity', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->timestamp('created_at')->nullable();
            $table->unique(['user_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_daily_activity');
        Schema::dropIfExists('daily_metrics');
        Schema::dropIfExists('recovery_logs');
    }
};
