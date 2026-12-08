<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('check_in_forms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->string('frequency', 16)->default('weekly'); // weekly|biweekly|monthly|once|custom
            $table->unsignedSmallInteger('custom_days')->nullable();
            $table->unsignedTinyInteger('due_weekday')->nullable(); // 0=Sun..6=Sat
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
            $table->index('gym_id');
        });

        Schema::create('check_in_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('form_id')->constrained('check_in_forms')->cascadeOnDelete();
            $table->string('type', 16); // text|textarea|number|rating|yes_no|select|multiselect|scale|photo|date
            $table->json('label');
            $table->json('help_text')->nullable();
            $table->json('options')->nullable(); // [{value, label:{en,ar}}]
            $table->decimal('min', 10, 2)->nullable();
            $table->decimal('max', 10, 2)->nullable();
            $table->boolean('is_required')->default(false);
            $table->unsignedInteger('order')->default(0);
            $table->string('metric_key', 32)->nullable(); // sleep|energy|stress|soreness|fatigue|mood|weight
            $table->timestamps();
            $table->index(['form_id', 'order']);
        });

        Schema::create('check_in_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('form_id')->constrained('check_in_forms')->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->date('start_date');
            $table->dateTime('next_due_at')->nullable()->index();
            $table->boolean('active')->default(true)->index();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index('gym_id');
            $table->unique(['form_id', 'player_id']);
        });

        Schema::create('check_ins', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('form_id')->constrained('check_in_forms')->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assignment_id')->nullable()->constrained('check_in_assignments')->nullOnDelete();
            $table->dateTime('due_at')->index();
            $table->dateTime('submitted_at')->nullable()->index();
            $table->string('status', 16)->default('pending')->index(); // pending|submitted|reviewed|overdue|missed
            $table->text('coach_feedback')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('reviewed_at')->nullable();
            $table->timestamp('reminded_at')->nullable();
            $table->timestamps();
            $table->index('gym_id');
            $table->index(['player_id', 'status']);
            $table->unique(['assignment_id', 'due_at']);
        });

        Schema::create('check_in_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('check_in_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->nullable()->constrained('check_in_questions')->nullOnDelete();
            $table->json('value')->nullable();
            $table->foreignId('media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->timestamps();
            $table->unique(['check_in_id', 'question_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('check_in_answers');
        Schema::dropIfExists('check_ins');
        Schema::dropIfExists('check_in_assignments');
        Schema::dropIfExists('check_in_questions');
        Schema::dropIfExists('check_in_forms');
    }
};
