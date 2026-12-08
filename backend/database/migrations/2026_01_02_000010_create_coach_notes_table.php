<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Private staff notes about a player (never exposed to the player).
        Schema::create('coach_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->nullableMorphs('notable'); // optional context: workout log, check-in, ...
            $table->text('body');
            $table->boolean('is_pinned')->default(false);
            $table->timestamps();
            $table->softDeletes();
            $table->index(['gym_id', 'player_id', 'is_pinned']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coach_notes');
    }
};
