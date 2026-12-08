<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Digital program marketplace: listings, purchases, reviews, coach payouts. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('marketplace_listings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('coach_id')->constrained()->cascadeOnDelete();
            // Training module owns `programs`; the FK is added only when that table exists at migrate time.
            $table->unsignedBigInteger('program_id')->nullable()->index();
            $table->string('slug', 160);
            $table->json('title');
            $table->json('description')->nullable();
            $table->json('target_audience')->nullable();
            $table->foreignId('cover_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->decimal('price', 10, 2)->default(0);
            $table->string('currency', 3)->default('USD');
            $table->unsignedSmallInteger('duration_weeks')->nullable();
            $table->string('difficulty', 20)->nullable();             // beginner | intermediate | advanced | all_levels
            $table->json('included_features')->nullable();            // {en:[..], ar:[..]}
            $table->string('status', 20)->default('draft')->index(); // draft | pending_review | published | rejected | archived
            $table->string('rejection_reason', 500)->nullable();
            $table->foreignId('moderated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('moderated_at')->nullable();
            $table->timestamp('published_at')->nullable()->index();
            $table->unsignedInteger('sales_count')->default(0);
            $table->decimal('rating_avg', 3, 2)->default(0);
            $table->unsignedInteger('rating_count')->default(0);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
            $table->index(['gym_id', 'coach_id']);
        });

        if (Schema::hasTable('programs')) {
            Schema::table('marketplace_listings', function (Blueprint $table) {
                $table->foreign('program_id')->references('id')->on('programs')->nullOnDelete();
            });
        }

        Schema::create('program_purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->constrained('marketplace_listings')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->nullable()->constrained()->nullOnDelete();
            $table->string('reference', 32)->unique();
            $table->decimal('price', 10, 2);
            $table->string('currency', 3);
            $table->unsignedBigInteger('payment_id')->nullable()->index(); // billing module `payments`
            $table->string('status', 16)->default('pending')->index();      // pending | paid | refunded
            $table->timestamp('purchased_at')->nullable();
            $table->timestamp('access_granted_at')->nullable();
            $table->unsignedBigInteger('program_assignment_id')->nullable();
            // "{listing}:{user}" while paid → at most one paid purchase per user+listing (NULLs never collide).
            $table->string('paid_key', 64)->nullable()->unique();
            $table->timestamps();
            $table->index(['user_id', 'listing_id']);
        });

        Schema::create('program_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->constrained('marketplace_listings')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_id')->unique()->constrained('program_purchases')->cascadeOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->string('title', 150)->nullable();
            $table->text('body')->nullable();
            $table->string('status', 16)->default('pending')->index(); // pending | approved | rejected
            $table->boolean('verified_purchase')->default(true);
            $table->foreignId('moderated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('moderated_at')->nullable();
            $table->timestamps();
            $table->index(['listing_id', 'status']);
        });

        Schema::create('coach_payouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('coach_id')->constrained()->cascadeOnDelete();
            $table->string('period', 20);                                // e.g. 2026-11
            $table->decimal('amount', 10, 2);
            $table->string('currency', 3);
            $table->string('status', 16)->default('pending')->index(); // pending | paid
            $table->timestamp('paid_at')->nullable();
            $table->string('reference', 120)->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();
            $table->index(['gym_id', 'coach_id', 'period']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coach_payouts');
        Schema::dropIfExists('program_reviews');
        Schema::dropIfExists('program_purchases');
        Schema::dropIfExists('marketplace_listings');
    }
};
