<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('nutrition_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->date('log_date');
            $table->string('meal_slot', 16); // breakfast | lunch | dinner | snack
            $table->foreignId('food_item_id')->nullable()->constrained('food_items')->nullOnDelete();
            $table->string('custom_name', 150)->nullable();
            $table->decimal('quantity', 10, 2)->default(1);
            $table->foreignId('serving_unit_id')->nullable()->constrained('serving_units')->nullOnDelete();
            $table->decimal('calories', 9, 2)->default(0);
            $table->decimal('protein_g', 8, 2)->default(0);
            $table->decimal('carbs_g', 8, 2)->default(0);
            $table->decimal('fat_g', 8, 2)->default(0);
            $table->string('notes', 500)->nullable();
            $table->timestamps();
            $table->index(['player_id', 'log_date']);
            $table->index(['gym_id', 'log_date']);
        });

        Schema::create('water_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->date('log_date');
            $table->unsignedInteger('amount_ml');
            $table->timestamp('logged_at')->nullable();
            $table->timestamps();
            $table->index(['player_id', 'log_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('water_logs');
        Schema::dropIfExists('nutrition_logs');
    }
};
