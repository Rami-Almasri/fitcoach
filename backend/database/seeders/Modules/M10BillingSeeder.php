<?php

namespace Database\Seeders\Modules;

use App\Models\Coupon;
use App\Models\Gym;
use App\Models\GymSubscription;
use App\Models\Invoice;
use App\Models\Membership;
use App\Models\MembershipEvent;
use App\Models\MembershipPlan;
use App\Models\NotificationTemplate;
use App\Models\Payment;
use App\Models\PlatformPlan;
use App\Models\Player;
use App\Services\Billing\InvoiceService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Billing catalogue (always): platform plans + notification templates.
 * Demo (non-production): Iron House membership plans, memberships, 6 months of invoices/payments, WELCOME10 coupon.
 * Idempotent.
 */
class M10BillingSeeder extends Seeder
{
    public function run(): void
    {
        $this->platformPlans();
        $this->templates();

        if (! app()->isProduction()) {
            $this->demo();
        }
    }

    private function platformPlans(): void
    {
        $plans = [
            ['starter', 'Starter', 'المبتدئ', 49, 2, 50, ['training', 'programs', 'progress', 'checkins', 'habits', 'messaging', 'payments', 'cms']],
            ['growth', 'Growth', 'النمو', 129, 10, 300, ['training', 'programs', 'progress', 'checkins', 'habits', 'recovery', 'calendar', 'messaging', 'nutrition', 'gamification', 'challenges', 'payments', 'cms']],
            ['pro', 'Pro', 'الاحترافية', 299, null, null, []], // empty = all modules untouched (unlimited)
        ];
        foreach ($plans as $i => [$slug, $en, $ar, $price, $coaches, $players, $modules]) {
            PlatformPlan::withTrashed()->updateOrCreate(['slug' => $slug], [
                'name' => ['en' => $en, 'ar' => $ar],
                'description' => ['en' => "{$en} plan for gyms", 'ar' => "باقة {$ar} للأندية"],
                'price' => $price,
                'currency' => 'USD',
                'interval' => 'month',
                'max_coaches' => $coaches,
                'max_players' => $players,
                'included_modules' => $modules,
                'trial_days' => 14,
                'is_active' => true,
                'sort_order' => $i,
                'deleted_at' => null,
            ]);
        }
    }

    private function templates(): void
    {
        $t = [
            'membership.activated' => [
                ['Membership activated', 'Hi {{player_name}}, your {{plan_name}} membership is now active until {{ends_at}}.'],
                ['تم تفعيل الاشتراك', 'مرحباً {{player_name}}، تم تفعيل اشتراك {{plan_name}} حتى {{ends_at}}.'],
                '/player/membership',
            ],
            'membership.expiring' => [
                ['Membership expiring soon', 'Hi {{player_name}}, your {{plan_name}} membership ends on {{ends_at}} ({{days}} days left). Renew to keep training without interruption.'],
                ['اشتراكك ينتهي قريباً', 'مرحباً {{player_name}}، ينتهي اشتراك {{plan_name}} في {{ends_at}} (متبقٍ {{days}} أيام). جدّد لتواصل التدريب دون انقطاع.'],
                '/player/membership',
            ],
            'membership.expired' => [
                ['Membership expired', 'Hi {{player_name}}, your {{plan_name}} membership has expired. Renew anytime from your membership page.'],
                ['انتهى الاشتراك', 'مرحباً {{player_name}}، انتهى اشتراك {{plan_name}}. يمكنك التجديد في أي وقت من صفحة الاشتراك.'],
                '/player/membership',
            ],
            'payment.completed' => [
                ['Payment received', 'Thanks {{player_name}}! We received your payment of {{amount}} {{currency}} (invoice {{invoice_number}}).'],
                ['تم استلام الدفعة', 'شكراً {{player_name}}! استلمنا دفعتك بقيمة {{amount}} {{currency}} (فاتورة {{invoice_number}}).'],
                '/player/membership',
            ],
            'payment.failed' => [
                ['Payment failed', 'Hi {{player_name}}, we could not process your payment of {{amount}} {{currency}} for {{plan_name}}. Please update your payment method.'],
                ['فشل الدفع', 'مرحباً {{player_name}}، تعذر معالجة دفعتك بقيمة {{amount}} {{currency}} لاشتراك {{plan_name}}. يرجى تحديث وسيلة الدفع.'],
                '/player/membership',
            ],
        ];
        foreach ($t as $event => [[$enTitle, $enBody], [$arTitle, $arBody], $url]) {
            foreach (['in_app', 'mail'] as $channel) {
                NotificationTemplate::withoutGymScope()->updateOrCreate(
                    ['gym_id' => null, 'event' => $event, 'channel' => $channel],
                    [
                        'title' => ['en' => $enTitle, 'ar' => $arTitle],
                        'body' => ['en' => $enBody, 'ar' => $arBody],
                        'variables' => ['player_name', 'plan_name', 'ends_at', 'days', 'amount', 'currency', 'invoice_number'],
                        'action_url' => $url,
                        'is_active' => true,
                    ]
                );
            }
        }
    }

    private function demo(): void
    {
        $gym = Gym::where('slug', 'iron-house')->first();
        if (! $gym) {
            return;
        }
        if ($growth = PlatformPlan::where('slug', 'growth')->first()) {
            GymSubscription::firstOrCreate(['gym_id' => $gym->id], [
                'platform_plan_id' => $growth->id, 'status' => 'active',
                'current_period_start' => now()->startOfMonth(), 'current_period_end' => now()->startOfMonth()->addMonth(),
                'provider' => 'manual',
            ]);
        }

        app(TenantContext::class)->runAs($gym->id, function () use ($gym) {
            $cur = 'AED';
            $plans = [];
            foreach ([
                ['basic', ['en' => 'Monthly Basic', 'ar' => 'الأساسية الشهرية'], 299, 'month', 1, null, null, ['training', 'progress'], [['en' => 'Full gym access', 'ar' => 'دخول كامل للنادي'], ['en' => 'Workout tracking app', 'ar' => 'تطبيق تتبع التمارين']], true],
                ['premium', ['en' => 'Coaching Premium', 'ar' => 'التدريب المميز'], 899, 'month', 1, null, null, ['training', 'programs', 'progress', 'checkins', 'nutrition', 'messaging'], [['en' => 'Personal coach', 'ar' => 'مدرب شخصي'], ['en' => 'Custom programs & nutrition', 'ar' => 'برامج وتغذية مخصصة'], ['en' => 'Weekly check-ins', 'ar' => 'متابعة أسبوعية']], true],
                ['vip', ['en' => 'Annual VIP', 'ar' => 'كبار الشخصيات السنوية'], 7999, 'year', 1, null, null, ['training', 'programs', 'progress', 'checkins', 'nutrition', 'messaging', 'recovery'], [['en' => 'Everything in Premium', 'ar' => 'كل مزايا الباقة المميزة'], ['en' => '2 months free', 'ar' => 'شهران مجاناً']], false],
                ['pack', ['en' => '10-Session Pack', 'ar' => 'باقة 10 جلسات'], 1200, 'one_time', 1, 90, 10, ['training'], [['en' => '10 coached sessions', 'ar' => '10 جلسات مع مدرب'], ['en' => 'Valid 90 days', 'ar' => 'صالحة 90 يوماً']], true],
            ] as $i => [$key, $name, $price, $interval, $count, $duration, $sessions, $modules, $features, $selfCancel]) {
                $plans[$key] = MembershipPlan::withTrashed()->where('gym_id', $gym->id)->where('name->en', $name['en'])->first()
                    ?? MembershipPlan::create([
                        'name' => $name,
                        'description' => ['en' => $name['en'].' membership at Iron House', 'ar' => 'اشتراك '.$name['ar'].' في آيرون هاوس'],
                        'price' => $price, 'currency' => $cur, 'billing_interval' => $interval, 'interval_count' => $count,
                        'duration_days' => $duration, 'max_sessions' => $sessions, 'included_modules' => $modules, 'features' => $features,
                        'is_public' => true, 'is_active' => true, 'self_cancel_allowed' => $selfCancel, 'sort_order' => $i,
                    ]);
            }

            Coupon::withTrashed()->firstOrCreate(['gym_id' => $gym->id, 'code' => 'WELCOME10'], [
                'description' => ['en' => '10% off your first membership', 'ar' => 'خصم 10% على اشتراكك الأول'],
                'type' => 'percent', 'value' => 10, 'per_user_limit' => 1, 'usage_limit' => 500, 'is_active' => true,
                'expires_at' => now()->addYear(),
            ]);

            $players = Player::with('user')->orderBy('id')->get()->keyBy(fn ($p) => strtolower((string) $p->user?->email));
            $scenario = [
                'player@ironhouse.test' => ['premium', 6, 'active'],
                'maya@ironhouse.test' => ['basic', 6, 'active'],
                'ethan@ironhouse.test' => ['vip', 5, 'active'],
                'noor@ironhouse.test' => ['basic', 4, 'past_due'],
                'liam@ironhouse.test' => ['basic', 3, 'expiring'],
                'hana@ironhouse.test' => ['premium', 2, 'active'],
                'karim@ironhouse.test' => ['pack', 1, 'active'],
            ];
            foreach ($scenario as $email => [$planKey, $months, $state]) {
                $player = $players->get($email);
                if (! $player || Membership::where('player_id', $player->id)->exists()) {
                    continue;
                }
                DB::transaction(fn () => $this->demoMembership($player, $plans[$planKey], $months, $state));
            }
        });
    }

    private function demoMembership(Player $player, MembershipPlan $plan, int $months, string $state): void
    {
        $start = now()->subMonths($months)->startOfDay()->addDays(2);
        $m = Membership::create([
            'player_id' => $player->id, 'plan_id' => $plan->id, 'status' => 'active', 'starts_at' => $start,
            'price' => $plan->price, 'currency' => $plan->currency, 'provider' => 'manual',
            'auto_renew' => $plan->isRecurring(), 'created_by' => null,
        ]);
        MembershipEvent::create(['membership_id' => $m->id, 'type' => 'activated', 'from_status' => 'pending', 'to_status' => 'active']);

        // Billing periods → invoices + payments (history for revenue charts).
        $periodStart = $start->copy();
        $periodEnd = $start->copy();
        $step = match ($plan->billing_interval) {
            'year' => fn (Carbon $d) => $d->copy()->addYearNoOverflow(),
            'one_time' => fn (Carbon $d) => $d->copy()->addDays($plan->duration_days ?? 3650),
            default => fn (Carbon $d) => $d->copy()->addMonthNoOverflow(),
        };
        do {
            $periodEnd = $step($periodStart);
            $isCurrent = ! $periodEnd->lessThan(now());
            if (! ($state === 'past_due' && $isCurrent)) {
                $this->paidInvoice($m, $plan, $periodStart);
            }
            if ($plan->billing_interval !== 'month') {
                break;
            }
            $periodStart = $periodEnd->copy();
        } while ($periodEnd->lessThan(now()));

        $attrs = ['current_period_start' => $periodEnd->copy()->sub($plan->billing_interval === 'year' ? '1 year' : '1 month'), 'current_period_end' => $periodEnd];
        if ($plan->billing_interval === 'one_time') {
            $attrs = ['current_period_start' => $start, 'current_period_end' => $periodEnd, 'ends_at' => $periodEnd];
        }
        if ($state === 'past_due') {
            $attrs += ['status' => 'past_due', 'past_due_at' => now()->subDay()];
            $attrs['current_period_end'] = now()->subDay();
            $open = app(InvoiceService::class)->forMembership($m, $plan);
            $open->forceFill(['due_date' => now()->subDay()->toDateString()])->save();
        } elseif ($state === 'expiring') {
            $attrs['current_period_end'] = now()->addDays(5);
        }
        $m->forceFill($attrs)->save();
    }

    private function paidInvoice(Membership $m, MembershipPlan $plan, Carbon $date): void
    {
        $service = app(InvoiceService::class);
        $invoice = Invoice::create([
            'player_id' => $m->player_id, 'membership_id' => $m->id, 'status' => 'paid',
            'number' => $service->nextNumber((int) $m->gym_id),
            'issue_date' => $date->toDateString(), 'due_date' => $date->toDateString(),
            'subtotal' => $plan->price, 'discount_total' => 0, 'tax_percent' => 0, 'tax_total' => 0,
            'total' => $plan->price, 'amount_paid' => $plan->price, 'currency' => $plan->currency,
            'paid_at' => $date->copy()->addHours(10), 'provider' => 'manual',
        ]);
        $invoice->items()->create([
            'description' => $plan->getTranslation('name', 'en'), 'quantity' => 1, 'unit_price' => $plan->price,
            'total' => $plan->price, 'itemable_type' => 'membership_plan', 'itemable_id' => $plan->id,
        ]);
        Payment::create([
            'player_id' => $m->player_id, 'payable_type' => 'membership', 'payable_id' => $m->id, 'invoice_id' => $invoice->id,
            'amount' => $plan->price, 'currency' => $plan->currency, 'status' => 'succeeded', 'provider' => 'manual',
            'method' => ['cash', 'bank_transfer', 'card_terminal'][$m->player_id % 3], 'paid_at' => $date->copy()->addHours(10),
            'idempotency_key' => 'seed:'.$m->gym_id.':'.$invoice->id,
        ]);
    }
}
