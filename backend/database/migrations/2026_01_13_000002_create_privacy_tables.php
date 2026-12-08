<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Data privacy: consents, data exports, deletion processing log. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('consents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('gym_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 24);                 // terms | privacy | health_data | marketing | photos
            $table->string('version', 32)->nullable();
            $table->timestamp('accepted_at')->useCurrent();
            $table->string('ip', 45)->nullable();
            $table->string('user_agent', 512)->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'type']);
        });

        Schema::create('data_exports', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('gym_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 16)->default('pending')->index(); // pending | processing | ready | failed | expired
            $table->string('format', 8)->nullable();                   // zip | json
            $table->string('disk', 32)->default('local');
            $table->string('path')->nullable();
            $table->unsignedBigInteger('size')->nullable();
            $table->text('error')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('privacy_deletions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->index();   // no FK: the log survives anonymization
            $table->unsignedBigInteger('gym_id')->nullable()->index();
            $table->timestamp('requested_at')->useCurrent();
            $table->timestamp('processed_at')->nullable();
            $table->string('mode', 16)->nullable();           // anonymize | delete
            $table->json('summary')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('privacy_deletions');
        Schema::dropIfExists('data_exports');
        Schema::dropIfExists('consents');
    }
};
