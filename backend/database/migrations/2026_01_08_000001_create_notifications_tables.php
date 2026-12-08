<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // In-app notifications (Laravel database channel format).
        Schema::create('notifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('type');
            $table->morphs('notifiable');
            $table->text('data');
            $table->timestamp('read_at')->nullable()->index();
            $table->timestamps();
        });

        // Admin-editable message templates per event/channel/locale (gym_id NULL = platform default).
        Schema::create('notification_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('event', 64)->index();          // e.g. workout.assigned, pr.created
            $table->string('channel', 16);                  // in_app | mail | push | sms
            $table->json('title');                          // translatable, supports {{variables}}
            $table->json('body');
            $table->json('variables')->nullable();          // documented variable names
            $table->string('action_url')->nullable();       // SPA path, may include {{variables}}
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['gym_id', 'event', 'channel']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_templates');
        Schema::dropIfExists('notifications');
    }
};
