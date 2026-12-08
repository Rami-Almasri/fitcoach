<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Additive extensions for the exercise library (module M03). Existing columns untouched.
 * - body_regions.side: left | right | center (figure's anatomical side) for mirroring / highlighting.
 * - exercises.usage_count index for "most used" sorting.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('body_regions', function (Blueprint $table) {
            $table->string('side', 8)->default('center')->after('view');
        });

        Schema::table('exercises', function (Blueprint $table) {
            $table->index('usage_count');
            $table->index(['status', 'gym_id']);
        });

        Schema::table('exercise_media', function (Blueprint $table) {
            $table->index(['exercise_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('exercise_media', fn (Blueprint $table) => $table->dropIndex(['exercise_id', 'status']));
        Schema::table('exercises', function (Blueprint $table) {
            $table->dropIndex(['usage_count']);
            $table->dropIndex(['status', 'gym_id']);
        });
        Schema::table('body_regions', fn (Blueprint $table) => $table->dropColumn('side'));
    }
};
