<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Shared library (gym_id NULL = platform-wide).
        Schema::create('measurement_types', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('slug', 80);
            $table->json('name');
            $table->string('unit_kind', 16)->default('length'); // length|weight|percent|count|custom
            $table->string('default_unit', 16)->nullable();       // canonical unit stored (cm, kg, %, ...)
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
        });

        Schema::create('player_measurements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('measurement_type_id')->constrained()->cascadeOnDelete();
            $table->decimal('value', 10, 2);
            $table->string('unit', 16);
            $table->date('measured_at');
            $table->string('note', 1000)->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index('gym_id');
            $table->index(['player_id', 'measurement_type_id', 'measured_at'], 'pm_player_type_date_idx');
        });

        Schema::create('progress_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('pose', 16)->default('front')->index(); // front|back|left|right|custom
            $table->string('custom_label', 80)->nullable();
            $table->date('taken_on')->index();
            $table->decimal('weight_kg', 5, 1)->nullable();
            $table->string('notes', 1000)->nullable();
            $table->string('visibility', 16)->default('coach')->index(); // private|coach|gym
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index('gym_id');
            $table->index(['player_id', 'taken_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('progress_photos');
        Schema::dropIfExists('player_measurements');
        Schema::dropIfExists('measurement_types');
    }
};
