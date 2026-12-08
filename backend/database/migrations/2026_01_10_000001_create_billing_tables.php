<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Billing module: (1) gym → player memberships, payments, invoices, coupons, webhooks;
 * (2) platform → gym SaaS subscriptions. Both layers share the payment gateway abstraction.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('membership_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->decimal('price', 10, 2)->default(0);
            $table->string('currency', 3);
            $table->string('billing_interval', 16)->default('month'); // one_time|day|week|month|year
            $table->unsignedSmallInteger('interval_count')->default(1);
            $table->unsignedInteger('duration_days')->nullable(); // fixed-term plans
            $table->unsignedSmallInteger('trial_days')->default(0);
            $table->json('features')->nullable();          // list of translatable bullets
            $table->json('included_modules')->nullable();  // feature keys
            $table->unsignedInteger('max_sessions')->nullable();
            $table->boolean('is_public')->default(true)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->boolean('self_cancel_allowed')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('provider_price_id')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['gym_id', 'sort_order']);
        });

        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->string('code', 40);                    // stored upper-case → case-insensitive unique
            $table->json('description')->nullable();
            $table->string('type', 10);                    // percent|fixed
            $table->decimal('value', 10, 2);
            $table->string('currency', 3)->nullable();     // for fixed
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->unsignedInteger('usage_limit')->nullable();
            $table->unsignedInteger('per_user_limit')->nullable();
            $table->unsignedInteger('times_redeemed')->default(0);
            $table->json('applicable_plan_ids')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'code']);
        });

        Schema::create('memberships', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained('membership_plans');
            $table->string('status', 16)->default('pending')->index();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamp('current_period_start')->nullable();
            $table->timestamp('current_period_end')->nullable()->index();
            $table->boolean('cancel_at_period_end')->default(false);
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancellation_reason', 500)->nullable();
            $table->timestamp('paused_at')->nullable();
            $table->timestamp('resume_at')->nullable();
            $table->timestamp('past_due_at')->nullable();
            $table->timestamp('expiring_notified_at')->nullable();
            $table->decimal('price', 10, 2)->default(0);
            $table->string('currency', 3);
            $table->foreignId('coupon_id')->nullable()->constrained()->nullOnDelete();
            $table->string('provider', 20)->default('manual');
            $table->string('provider_subscription_id')->nullable()->index();
            $table->boolean('auto_renew')->default(true);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['gym_id', 'status']);
            $table->index(['gym_id', 'player_id']);
        });

        Schema::create('membership_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('membership_id')->constrained()->cascadeOnDelete();
            $table->string('type', 32);                    // created|activated|paused|resumed|cancelled|...
            $table->string('from_status', 16)->nullable();
            $table->string('to_status', 16)->nullable();
            $table->json('meta')->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at')->nullable()->index();
        });

        // One row per gym; locked FOR UPDATE to hand out gap-free sequential invoice numbers.
        Schema::create('invoice_sequences', function (Blueprint $table) {
            $table->foreignId('gym_id')->primary()->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('last_number')->default(0);
            $table->timestamps();
        });

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('membership_id')->nullable()->constrained()->nullOnDelete();
            $table->string('number', 40)->nullable();      // assigned when finalized (draft → open)
            $table->string('status', 16)->default('draft')->index();
            $table->date('issue_date')->nullable();
            $table->date('due_date')->nullable()->index();
            $table->decimal('subtotal', 10, 2)->default(0);
            $table->decimal('discount_total', 10, 2)->default(0);
            $table->decimal('tax_percent', 5, 2)->default(0);
            $table->decimal('tax_total', 10, 2)->default(0);
            $table->decimal('total', 10, 2)->default(0);
            $table->decimal('amount_paid', 10, 2)->default(0);
            $table->string('currency', 3);
            $table->foreignId('coupon_id')->nullable()->constrained()->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('voided_at')->nullable();
            $table->string('provider', 20)->nullable();
            $table->string('provider_checkout_id')->nullable()->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'number']);
            $table->index(['gym_id', 'player_id']);
        });

        Schema::create('invoice_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $table->string('description');
            $table->decimal('quantity', 10, 2)->default(1);
            $table->decimal('unit_price', 10, 2)->default(0);
            $table->decimal('total', 10, 2)->default(0);
            $table->nullableMorphs('itemable');
            $table->timestamps();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->nullable()->constrained()->nullOnDelete();
            $table->nullableMorphs('payable');
            $table->foreignId('invoice_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('amount', 10, 2);
            $table->string('currency', 3);
            $table->string('status', 20)->default('pending')->index();
            $table->string('provider', 20)->default('manual')->index();
            $table->string('provider_payment_id')->nullable()->unique();
            $table->string('method', 30)->nullable();      // cash|bank_transfer|card|...
            $table->timestamp('paid_at')->nullable()->index();
            $table->string('failure_reason', 500)->nullable();
            $table->decimal('refunded_amount', 10, 2)->default(0);
            $table->string('idempotency_key', 191)->nullable()->unique();
            $table->json('meta')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['gym_id', 'status', 'paid_at']);
        });

        Schema::create('refunds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('payment_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 10, 2);
            $table->string('reason', 500)->nullable();
            $table->string('status', 16)->default('succeeded'); // pending|succeeded|failed
            $table->string('provider_refund_id')->nullable()->unique();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('coupon_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('coupon_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('invoice_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->timestamp('redeemed_at')->useCurrent();
            $table->timestamps();
            $table->unique(['coupon_id', 'invoice_id']);
            $table->index(['coupon_id', 'player_id']);
        });

        Schema::create('webhook_events', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 20);
            $table->string('event_id', 191);
            $table->string('type', 100)->index();
            $table->string('payload_hash', 64);
            $table->json('payload')->nullable();
            $table->foreignId('gym_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 16)->default('received')->index();
            $table->unsignedInteger('attempts')->default(0);
            $table->timestamp('processed_at')->nullable();
            $table->text('error')->nullable();
            $table->timestamps();
            $table->unique(['provider', 'event_id']);
        });

        // ---- SaaS platform billing (platform → gym) ----
        Schema::create('platform_plans', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 60)->unique();
            $table->json('name');
            $table->json('description')->nullable();
            $table->decimal('price', 10, 2)->default(0);
            $table->string('currency', 3)->default('USD');
            $table->string('interval', 10)->default('month'); // month|year
            $table->unsignedInteger('max_coaches')->nullable();
            $table->unsignedInteger('max_players')->nullable();
            $table->json('included_modules')->nullable();
            $table->unsignedSmallInteger('trial_days')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('provider_price_id')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('gym_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('platform_plan_id')->constrained('platform_plans');
            $table->string('status', 16)->default('active')->index(); // trial|active|past_due|cancelled|expired
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamp('current_period_start')->nullable();
            $table->timestamp('current_period_end')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('provider', 20)->default('manual');
            $table->string('provider_customer_id')->nullable();
            $table->string('provider_subscription_id')->nullable()->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['gym_subscriptions', 'platform_plans', 'webhook_events', 'coupon_redemptions', 'refunds', 'payments',
            'invoice_items', 'invoices', 'invoice_sequences', 'membership_events', 'memberships', 'coupons', 'membership_plans'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
