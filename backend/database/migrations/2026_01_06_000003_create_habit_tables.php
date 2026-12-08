<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('habits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->string('icon', 64)->nullable();
            $table->string('color', 16)->nullable();
            $table->string('frequency', 16)->default('daily'); // daily|weekly|specific_days
            $table->json('days')->nullable(); // [0..6] (0 = Sunday) for specific_days
            $table->decimal('target_value', 10, 2)->nullable();
            $table->string('unit', 24)->nullable();
            $table->string('metric_key', 32)->nullable(); // water|steps|sleep
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
            $table->index('gym_id');
        });

        Schema::create('habit_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('habit_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->decimal('target_override', 10, 2)->nullable();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->boolean('active')->default(true)->index();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index('gym_id');
            $table->index(['player_id', 'active']);
        });

        Schema::create('habit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('habit_assignment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->date('log_date');
            $table->decimal('value', 10, 2)->nullable();
            $table->boolean('completed')->default(false);
            $table->string('note', 500)->nullable();
            $table->timestamps();
            $table->index('gym_id');
            $table->unique(['habit_assignment_id', 'log_date']);
            $table->index(['player_id', 'log_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('habit_logs');
        Schema::dropIfExists('habit_assignments');
        Schema::dropIfExists('habits');
    }
};
