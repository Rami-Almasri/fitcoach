<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('coaches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('slug');
            $table->json('bio')->nullable();
            $table->json('specialization')->nullable();
            $table->json('certifications')->nullable(); // list of {name, issuer, year}
            $table->unsignedTinyInteger('years_experience')->nullable();
            $table->date('hire_date')->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->boolean('is_public')->default(false)->index();
            $table->boolean('accepts_new_clients')->default(true);
            $table->unsignedInteger('max_clients')->nullable();
            $table->json('social_links')->nullable();
            $table->json('availability')->nullable(); // weekly slots {mon:[["09:00","12:00"]]}
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
            $table->unique('user_id');
        });

        Schema::create('players', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('coach_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('experience_level_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('primary_goal_id')->nullable()->constrained('training_goals')->nullOnDelete();
            $table->date('date_of_birth')->nullable();
            $table->string('gender', 20)->nullable();
            $table->decimal('height_cm', 5, 1)->nullable();
            $table->decimal('weight_kg', 5, 1)->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->date('start_date')->nullable();
            $table->text('notes')->nullable();
            $table->string('emergency_contact_name')->nullable();
            $table->string('emergency_contact_phone', 40)->nullable();
            $table->json('tags')->nullable();
            $table->json('preferences')->nullable();
            $table->string('profile_visibility', 20)->default('coach');
            $table->timestamp('onboarded_at')->nullable();
            $table->timestamp('consented_at')->nullable();
            $table->timestamp('last_activity_at')->nullable()->index();
            $table->timestamps();
            $table->softDeletes();
            $table->unique('user_id');
            $table->index(['gym_id', 'coach_id']);
        });

        Schema::create('player_goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('training_goal_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title');
            $table->boolean('is_primary')->default(false);
            $table->decimal('target_weight_kg', 5, 1)->nullable();
            $table->decimal('target_body_fat', 4, 1)->nullable();
            $table->foreignId('target_exercise_id')->nullable(); // FK added by exercise module
            $table->decimal('target_value', 8, 2)->nullable();
            $table->string('target_unit', 16)->nullable();
            $table->date('target_date')->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->timestamp('achieved_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('player_goals');
        Schema::dropIfExists('players');
        Schema::dropIfExists('coaches');
    }
};
