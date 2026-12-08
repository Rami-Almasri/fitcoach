<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Per-user opt-outs per event × channel (missing row = enabled).
        Schema::create('notification_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('event', 64);
            $table->string('channel', 16); // in_app | mail | push
            $table->boolean('enabled')->default(true);
            $table->timestamps();
            $table->unique(['user_id', 'event', 'channel']);
        });

        // Device registrations for push (Web Push / FCM / APNs). Keys are stored encrypted.
        Schema::create('push_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 16); // webpush | fcm | apns
            $table->text('endpoint'); // Web Push endpoint URL or FCM/APNs device token
            $table->char('endpoint_hash', 64)->unique(); // sha256(type|endpoint) for lookups/uniqueness
            $table->text('keys')->nullable(); // encrypted JSON (p256dh, auth)
            $table->string('device_name', 120)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('push_subscriptions');
        Schema::dropIfExists('notification_preferences');
    }
};
