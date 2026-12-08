<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gym_classes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->foreignId('coach_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('capacity')->default(10);
            $table->string('location')->nullable();
            $table->unsignedSmallInteger('duration_minutes')->default(60);
            $table->string('color', 16)->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
            $table->index('gym_id');
        });

        Schema::create('class_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('class_id')->constrained('gym_classes')->cascadeOnDelete();
            $table->dateTime('starts_at')->index(); // UTC
            $table->dateTime('ends_at');
            $table->unsignedInteger('capacity')->nullable(); // override of class capacity
            $table->string('status', 16)->default('scheduled')->index(); // scheduled|cancelled
            $table->timestamps();
            $table->index('gym_id');
            $table->unique(['class_id', 'starts_at']);
        });

        Schema::create('class_bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('session_id')->constrained('class_sessions')->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->string('status', 16)->default('booked')->index(); // booked|waitlisted|cancelled|attended|no_show
            $table->timestamp('booked_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();
            $table->index('gym_id');
            $table->unique(['session_id', 'player_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('class_bookings');
        Schema::dropIfExists('class_sessions');
        Schema::dropIfExists('gym_classes');
    }
};
