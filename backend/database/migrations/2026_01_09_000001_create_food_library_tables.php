<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Food database (shared libraries: gym_id NULL = platform catalogue, otherwise gym-specific).
 * Nutrient values on food_items are PER SERVING (serving_size x serving_unit).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('food_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('slug', 80);
            $table->json('name');
            $table->string('icon', 64)->nullable();
            $table->string('color', 16)->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['gym_id', 'slug']);
        });

        Schema::create('serving_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('code', 32); // technical key: g, ml, piece, cup, serving...
            $table->json('name');
            $table->decimal('grams_equivalent', 10, 3)->nullable(); // NULL = not convertible by weight
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['gym_id', 'code']);
        });

        Schema::create('food_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->string('brand', 120)->nullable();
            $table->foreignId('category_id')->nullable()->constrained('food_categories')->nullOnDelete();
            $table->decimal('serving_size', 10, 2)->default(100);
            $table->foreignId('serving_unit_id')->nullable()->constrained('serving_units')->nullOnDelete();
            $table->decimal('calories', 8, 2)->default(0);
            $table->decimal('protein_g', 8, 2)->default(0);
            $table->decimal('carbs_g', 8, 2)->default(0);
            $table->decimal('fat_g', 8, 2)->default(0);
            $table->decimal('fiber_g', 8, 2)->nullable();
            $table->decimal('sugar_g', 8, 2)->nullable();
            $table->decimal('sodium_mg', 9, 2)->nullable();
            $table->string('barcode', 64)->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'barcode']);
            $table->index('barcode');
            $table->index('category_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('food_items');
        Schema::dropIfExists('serving_units');
        Schema::dropIfExists('food_categories');
    }
};
