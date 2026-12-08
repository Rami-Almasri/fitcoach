<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Exercise library + anatomy. All tables are shared libraries: gym_id NULL = platform content.
 * Anatomy model: body_regions (visual, clickable areas per view with an SVG/3D identifier)
 *   → muscle_groups (anatomical, hierarchical) via body_region_muscle
 *   → exercises via exercise_muscle (role: primary|secondary|stabilizer, activation %).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('muscle_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('muscle_groups')->nullOnDelete();
            $table->string('slug');
            $table->json('name');
            $table->json('description')->nullable();
            $table->string('region', 32)->nullable()->index(); // upper_body | lower_body | core | full_body
            $table->string('body_side', 16)->default('both'); // front | back | both
            $table->string('anatomy_image_path')->nullable();
            $table->string('model_identifier', 128)->nullable(); // 3D mesh / SVG id
            $table->string('color', 16)->nullable();
            $table->unsignedSmallInteger('recovery_hours')->nullable(); // estimate override
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
        });

        Schema::create('body_regions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('slug');
            $table->json('name');
            $table->string('view', 8)->index(); // front | back | left | right
            $table->string('svg_id', 128); // id of the shape in the body map asset
            $table->string('model_identifier', 128)->nullable(); // future 3D mesh name
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['gym_id', 'slug']);
            $table->index(['view', 'svg_id']);
        });

        Schema::create('body_region_muscle', function (Blueprint $table) {
            $table->id();
            $table->foreignId('body_region_id')->constrained()->cascadeOnDelete();
            $table->foreignId('muscle_group_id')->constrained()->cascadeOnDelete();
            $table->unique(['body_region_id', 'muscle_group_id']);
        });

        foreach (['equipment', 'exercise_categories', 'movement_patterns'] as $name) {
            Schema::create($name, function (Blueprint $table) use ($name) {
                $table->id();
                $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
                $table->string('slug');
                $table->json('name');
                $table->json('description')->nullable();
                if ($name === 'equipment') {
                    $table->string('image_path')->nullable();
                    $table->boolean('weight_applicable')->default(true);
                }
                if ($name === 'exercise_categories') {
                    $table->string('icon', 64)->nullable();
                    $table->string('color', 16)->nullable();
                }
                $table->boolean('is_active')->default(true)->index();
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();
                $table->softDeletes();
                $table->unique(['gym_id', 'slug']);
            });
        }

        Schema::create('exercises', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('movement_pattern_id')->nullable()->constrained()->nullOnDelete();
            $table->string('slug');
            $table->json('name');
            $table->json('description')->nullable();
            $table->json('instructions')->nullable();
            $table->json('setup_instructions')->nullable();
            $table->json('execution_instructions')->nullable();
            $table->json('breathing_instructions')->nullable();
            $table->json('common_mistakes')->nullable();
            $table->json('safety_notes')->nullable();
            $table->string('difficulty', 16)->default('beginner')->index(); // beginner|intermediate|advanced
            // Tracking model drives the prescription/logging UI:
            // weight_reps | reps | time | distance | distance_time | weight_time
            $table->string('tracking_type', 20)->default('weight_reps');
            $table->string('mechanic', 16)->nullable(); // compound | isolation
            $table->string('laterality', 16)->default('bilateral'); // bilateral | unilateral
            $table->string('force', 16)->nullable(); // push | pull | static
            $table->boolean('allow_substitution')->default(true);
            $table->string('video_url')->nullable(); // external provider (YouTube/Vimeo)
            $table->string('thumbnail_path')->nullable();
            $table->json('seo_title')->nullable();
            $table->json('seo_description')->nullable();
            $table->string('status', 16)->default('published')->index(); // draft | published | archived
            $table->unsignedInteger('usage_count')->default(0);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
            $table->index('tracking_type');
        });

        Schema::create('exercise_muscle', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exercise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('muscle_group_id')->constrained()->cascadeOnDelete();
            $table->string('role', 16)->default('primary'); // primary | secondary | stabilizer
            $table->unsignedTinyInteger('activation')->nullable(); // 0-100 estimate
            $table->unique(['exercise_id', 'muscle_group_id']);
            $table->index(['muscle_group_id', 'role']);
        });

        Schema::create('equipment_exercise', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exercise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('equipment_id')->constrained('equipment')->cascadeOnDelete();
            $table->boolean('is_optional')->default(false);
            $table->unique(['exercise_id', 'equipment_id']);
        });

        Schema::create('exercise_exercise_category', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exercise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('exercise_category_id')->constrained()->cascadeOnDelete();
            $table->unique(['exercise_id', 'exercise_category_id'], 'ex_cat_unique');
        });

        Schema::create('exercise_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exercise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('type', 16); // video | animation | image
            $table->string('external_url')->nullable();
            $table->string('provider', 32)->nullable(); // upload | youtube | vimeo
            $table->json('caption')->nullable();
            $table->string('language', 10)->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->boolean('is_primary')->default(false);
            $table->string('status', 16)->default('active');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // Typed relationships between exercises: alternative | progression | regression
        Schema::create('exercise_relations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exercise_id')->constrained()->cascadeOnDelete();
            $table->foreignId('related_exercise_id')->constrained('exercises')->cascadeOnDelete();
            $table->string('type', 16)->index(); // alternative | progression | regression
            $table->string('reason', 32)->nullable(); // equipment_unavailable | difficulty | injury | beginner
            $table->json('notes')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['exercise_id', 'related_exercise_id', 'type'], 'ex_rel_unique');
        });

        Schema::table('player_goals', function (Blueprint $table) {
            $table->foreign('target_exercise_id')->references('id')->on('exercises')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('player_goals', fn (Blueprint $table) => $table->dropForeign(['target_exercise_id']));
        foreach (['exercise_relations', 'exercise_media', 'exercise_exercise_category', 'equipment_exercise', 'exercise_muscle',
            'exercises', 'movement_patterns', 'exercise_categories', 'equipment', 'body_region_muscle', 'body_regions', 'muscle_groups'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
