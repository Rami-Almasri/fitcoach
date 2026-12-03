<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('roles', function (Blueprint $table) {
            $table->string('description')->nullable()->after('name');
            $table->boolean('is_locked')->default(false)->after('description');
            $table->unsignedInteger('sort_order')->default(0);
        });

        Schema::table('permissions', function (Blueprint $table) {
            $table->string('group', 64)->nullable()->after('name')->index();
            $table->string('description')->nullable()->after('group');
        });

        // Typed settings: platform defaults (gym_id NULL) overridden per gym.
        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('group', 64)->index();
            $table->string('key', 128);
            $table->string('type', 20);
            $table->text('value')->nullable();
            $table->timestamps();
            $table->unique(['gym_id', 'key']);
        });

        Schema::create('features', function (Blueprint $table) {
            $table->id();
            $table->string('key', 64)->unique();
            $table->json('name');
            $table->json('description')->nullable();
            $table->string('group', 64)->nullable();
            $table->boolean('default_enabled')->default(true);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('gym_features', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('feature_id')->constrained()->cascadeOnDelete();
            $table->boolean('enabled');
            $table->timestamps();
            $table->unique(['gym_id', 'feature_id']);
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 64)->index();
            $table->string('auditable_type')->nullable();
            $table->unsignedBigInteger('auditable_id')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->json('meta')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 512)->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
            $table->index(['auditable_type', 'auditable_id']);
        });

        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('gym_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->nullableMorphs('model');
            $table->string('collection', 64)->index();
            $table->string('disk', 32);
            $table->string('path');
            $table->string('thumbnail_path')->nullable();
            $table->string('original_name');
            $table->string('mime_type', 128);
            $table->string('kind', 16)->index(); // image | video | document
            $table->unsignedBigInteger('size');
            $table->unsignedInteger('width')->nullable();
            $table->unsignedInteger('height')->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->boolean('is_private')->default(false);
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('languages', function (Blueprint $table) {
            $table->id();
            $table->string('code', 10)->unique();
            $table->string('name');
            $table->string('native_name');
            $table->string('direction', 3)->default('ltr');
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // Shared lookup libraries (gym_id NULL = platform-wide).
        foreach (['experience_levels', 'training_goals'] as $name) {
            Schema::create($name, function (Blueprint $table) use ($name) {
                $table->id();
                $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
                $table->string('slug');
                $table->json('name');
                $table->json('description')->nullable();
                if ($name === 'training_goals') {
                    $table->string('icon', 64)->nullable();
                    $table->string('color', 16)->nullable();
                    $table->json('metadata')->nullable();
                } else {
                    $table->unsignedTinyInteger('rank')->default(0);
                }
                $table->boolean('is_active')->default(true)->index();
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();
                $table->softDeletes();
                $table->unique(['gym_id', 'slug']);
            });
        }

        Schema::create('custom_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('entity_type', 32)->index(); // player | coach | gym ...
            $table->string('key', 64);
            $table->json('label');
            $table->string('type', 20); // text|number|select|multiselect|boolean|date|textarea
            $table->json('options')->nullable();
            $table->json('help_text')->nullable();
            $table->boolean('is_required')->default(false);
            $table->boolean('is_active')->default(true);
            $table->boolean('visible_to_player')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['gym_id', 'entity_type', 'key']);
        });

        Schema::create('custom_field_values', function (Blueprint $table) {
            $table->id();
            $table->foreignId('custom_field_id')->constrained()->cascadeOnDelete();
            $table->morphs('entity');
            $table->text('value')->nullable();
            $table->timestamps();
            $table->unique(['custom_field_id', 'entity_type', 'entity_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('custom_field_values');
        Schema::dropIfExists('custom_fields');
        Schema::dropIfExists('training_goals');
        Schema::dropIfExists('experience_levels');
        Schema::dropIfExists('languages');
        Schema::dropIfExists('media');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('gym_features');
        Schema::dropIfExists('features');
        Schema::dropIfExists('settings');
    }
};
