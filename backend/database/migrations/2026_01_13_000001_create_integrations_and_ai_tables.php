<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Integrations registry (per-gym configuration) and AI drafts. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gym_integrations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->string('key', 40);                                   // catalogue key (config/fitcoach_integrations.php)
            $table->boolean('is_enabled')->default(false);
            $table->text('credentials')->nullable();                     // encrypted:array — never returned by the API
            $table->json('settings')->nullable();
            $table->string('status', 16)->default('disabled')->index(); // connected | error | disabled
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamp('last_tested_at')->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();
            $table->unique(['gym_id', 'key']);
        });

        Schema::create('ai_drafts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 32)->index();                        // workout_draft | progress_summary | exercise_alternatives | player_insight
            $table->json('input');
            $table->json('output')->nullable();
            $table->string('status', 16)->default('pending')->index(); // pending | ready | failed | accepted | discarded
            $table->string('provider', 32)->nullable();
            $table->string('model', 80)->nullable();
            $table->unsignedInteger('tokens')->default(0);
            $table->text('error')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['gym_id', 'user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_drafts');
        Schema::dropIfExists('gym_integrations');
    }
};
