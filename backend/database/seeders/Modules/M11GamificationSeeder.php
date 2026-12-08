<?php

namespace Database\Seeders\Modules;

use App\Models\Badge;
use App\Models\Challenge;
use App\Models\ChallengeParticipant;
use App\Models\Gym;
use App\Models\Leaderboard;
use App\Models\Level;
use App\Models\NotificationTemplate;
use App\Models\Player;
use App\Models\PointRule;
use App\Models\User;
use App\Services\Gamification\BadgeEvaluator;
use App\Services\Gamification\ChallengeService;
use App\Services\Gamification\PointsService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Gamification catalogue (always): default point rules (from gamification.* settings), 10 levels, 15 badges,
 * notification templates. Demo (non-production): Iron House leaderboards, challenges with participants,
 * points replayed from existing workout/PR/check-in/habit history (only when those tables exist). Idempotent.
 */
class M11GamificationSeeder extends Seeder
{
    public function run(): void
    {
        $this->pointRules();
        $this->levels();
        $this->badges();
        $this->templates();

        if (! app()->isProduction()) {
            $this->demo();
        }
    }

    private function pointRules(): void
    {
        $s = fn ($k, $d) => (int) settings()->get($k, $d, null);
        $rules = [
            'workout.completed' => [['en' => 'Workout completed', 'ar' => 'إكمال تمرين'], $s('gamification.points_per_workout', 10), 3],
            'pr.created' => [['en' => 'Personal record', 'ar' => 'رقم قياسي شخصي'], $s('gamification.points_per_pr', 25), 10],
            'checkin.submitted' => [['en' => 'Check-in submitted', 'ar' => 'إرسال المتابعة'], $s('gamification.points_per_checkin', 5), 2],
            'habit.logged' => [['en' => 'Habit logged', 'ar' => 'تسجيل عادة'], $s('gamification.points_per_habit', 2), 10],
            'challenge.completed' => [['en' => 'Challenge completed', 'ar' => 'إكمال تحدٍ'], $s('gamification.points_per_challenge', 50), null],
            'login.daily' => [['en' => 'Daily login', 'ar' => 'تسجيل الدخول اليومي'], $s('gamification.points_daily_login', 1), 1],
        ];
        foreach ($rules as $key => [$name, $points, $cap]) {
            PointRule::withoutGymScope()->updateOrCreate(['gym_id' => null, 'event_key' => $key], [
                'name' => $name, 'points' => $points, 'xp' => $points * 10, 'daily_cap' => $cap, 'is_active' => true,
            ]);
        }
    }

    private function levels(): void
    {
        $levels = [
            ['Rookie', 'مبتدئ', 0, '#9CA3AF'], ['Novice', 'مستجد', 500, '#A3E635'], ['Regular', 'منتظم', 1500, '#34D399'],
            ['Committed', 'ملتزم', 3000, '#22D3EE'], ['Athlete', 'رياضي', 5000, '#60A5FA'], ['Warrior', 'محارب', 8000, '#818CF8'],
            ['Elite', 'نخبة', 12000, '#A78BFA'], ['Champion', 'بطل', 17000, '#F472B6'], ['Master', 'محترف', 23000, '#FB923C'],
            ['Legend', 'أسطورة', 30000, '#FACC15'],
        ];
        foreach ($levels as $i => [$en, $ar, $xp, $color]) {
            Level::withoutGymScope()->updateOrCreate(['gym_id' => null, 'number' => $i + 1], [
                'name' => ['en' => $en, 'ar' => $ar], 'min_xp' => $xp, 'icon' => 'military_tech', 'color' => $color,
            ]);
        }
    }

    private function badges(): void
    {
        $badges = [
            ['first-workout', 'First Workout', 'التمرين الأول', 'Complete your first workout', 'أكمل تمرينك الأول', 'workouts_completed', 1, 'all_time', 'bronze', 'fitness_center'],
            ['workouts-10', '10 Workouts', '10 تمارين', 'Complete 10 workouts', 'أكمل 10 تمارين', 'workouts_completed', 10, 'all_time', 'bronze', 'fitness_center'],
            ['workouts-50', '50 Workouts', '50 تمريناً', 'Complete 50 workouts', 'أكمل 50 تمريناً', 'workouts_completed', 50, 'all_time', 'silver', 'fitness_center'],
            ['workouts-100', '100 Workouts', '100 تمرين', 'Complete 100 workouts', 'أكمل 100 تمرين', 'workouts_completed', 100, 'all_time', 'gold', 'fitness_center'],
            ['monthly-grinder', 'Monthly Grinder', 'مثابر الشهر', '12 workouts in 30 days', '12 تمريناً خلال 30 يوماً', 'workouts_completed', 12, '30d', 'silver', 'event_repeat'],
            ['first-pr', 'First PR', 'أول رقم قياسي', 'Set your first personal record', 'سجّل أول رقم قياسي شخصي', 'prs_total', 1, 'all_time', 'bronze', 'emoji_events'],
            ['prs-10', '10 PRs', '10 أرقام قياسية', 'Set 10 personal records', 'سجّل 10 أرقام قياسية', 'prs_total', 10, 'all_time', 'silver', 'emoji_events'],
            ['streak-7', '7-Day Streak', 'سلسلة 7 أيام', 'Train 7 days in a row', 'تمرّن 7 أيام متتالية', 'streak_days', 7, 'all_time', 'silver', 'local_fire_department'],
            ['streak-30', '30-Day Streak', 'سلسلة 30 يوماً', 'Train 30 days in a row', 'تمرّن 30 يوماً متتالياً', 'streak_days', 30, 'all_time', 'gold', 'local_fire_department'],
            ['checkin-champion', 'Check-in Champion', 'بطل المتابعات', 'Submit 10 check-ins', 'أرسل 10 متابعات', 'checkins_submitted', 10, 'all_time', 'silver', 'fact_check'],
            ['hydration-hero', 'Hydration Hero', 'بطل الترطيب', 'Log 30 completed habits', 'سجّل 30 عادة مكتملة', 'habit_logs', 30, 'all_time', 'silver', 'water_drop'],
            ['points-1000', 'Point Collector', 'جامع النقاط', 'Earn 1,000 points', 'اجمع 1000 نقطة', 'points_total', 1000, 'all_time', 'gold', 'stars'],
            ['challenge-winner', 'Challenge Winner', 'الفائز بالتحدي', 'Complete a challenge', 'أكمل تحدياً', 'challenge_wins', 1, 'all_time', 'gold', 'workspace_premium'],
            ['challenge-veteran', 'Challenge Veteran', 'خبير التحديات', 'Complete 5 challenges', 'أكمل 5 تحديات', 'challenge_wins', 5, 'all_time', 'platinum', 'workspace_premium'],
            ['night-owl', 'Secret Grinder', 'المثابر السري', 'A secret achievement', 'إنجاز سري', 'workouts_completed', 250, 'all_time', 'platinum', 'nights_stay', true],
        ];
        foreach ($badges as $i => $b) {
            [$slug, $en, $ar, $dEn, $dAr, $metric, $value, $period, $tier, $icon] = $b;
            Badge::withoutGymScope()->withTrashed()->updateOrCreate(['gym_id' => null, 'slug' => $slug], [
                'name' => ['en' => $en, 'ar' => $ar],
                'description' => ['en' => $dEn, 'ar' => $dAr],
                'icon' => $icon, 'tier' => $tier,
                'color' => ['bronze' => '#CD7F32', 'silver' => '#C0C0C0', 'gold' => '#FFD700', 'platinum' => '#E5E4E2'][$tier],
                'criteria' => ['metric' => $metric, 'operator' => 'gte', 'value' => $value, 'period' => $period],
                'points_reward' => ['bronze' => 10, 'silver' => 25, 'gold' => 50, 'platinum' => 100][$tier],
                'is_active' => true, 'is_secret' => $b[10] ?? false, 'sort_order' => $i, 'deleted_at' => null,
            ]);
        }
    }

    private function templates(): void
    {
        $t = [
            'badge.earned' => [['New badge: {{badge_name}}', 'Congrats {{player_name}}! You earned the "{{badge_name}}" badge.'], ['شارة جديدة: {{badge_name}}', 'تهانينا {{player_name}}! حصلت على شارة "{{badge_name}}".'], '/player/gamification'],
            'challenge.joined' => [['Challenge joined', 'You joined "{{challenge_name}}". It ends on {{ends_at}} — good luck, {{player_name}}!'], ['انضممت إلى التحدي', 'انضممت إلى "{{challenge_name}}". ينتهي في {{ends_at}} — بالتوفيق يا {{player_name}}!'], '/player/challenges'],
        ];
        foreach ($t as $event => [[$enT, $enB], [$arT, $arB], $url]) {
            foreach (['in_app', 'mail'] as $channel) {
                NotificationTemplate::withoutGymScope()->updateOrCreate(['gym_id' => null, 'event' => $event, 'channel' => $channel], [
                    'title' => ['en' => $enT, 'ar' => $arT], 'body' => ['en' => $enB, 'ar' => $arB],
                    'variables' => ['player_name', 'badge_name', 'challenge_name', 'ends_at'], 'action_url' => $url, 'is_active' => true,
                ]);
            }
        }
    }

    private function demo(): void
    {
        $gym = Gym::where('slug', 'iron-house')->first();
        if (! $gym) {
            return;
        }
        app(TenantContext::class)->runAs($gym->id, function () use ($gym) {
            foreach ([
                [['en' => 'Weekly Points', 'ar' => 'نقاط الأسبوع'], 'points', 'week'],
                [['en' => 'Monthly Workouts', 'ar' => 'تمارين الشهر'], 'workouts', 'month'],
                [['en' => 'All-time PRs', 'ar' => 'الأرقام القياسية الكلية'], 'prs', 'all_time'],
            ] as $i => [$name, $metric, $period]) {
                Leaderboard::firstOrCreate(['gym_id' => $gym->id, 'metric' => $metric, 'period' => $period], ['name' => $name, 'is_active' => true, 'sort_order' => $i]);
            }

            $players = Player::with('user')->orderBy('id')->get();
            // Most demo players opt in to leaderboards.
            foreach ($players as $i => $p) {
                $prefs = $p->preferences ?? [];
                if (! array_key_exists('leaderboard_opt_in', $prefs)) {
                    $prefs['leaderboard_opt_in'] = $i % 4 !== 3;
                    $p->forceFill(['preferences' => $prefs])->saveQuietly();
                }
            }

            $this->replayHistory($players);

            $owner = User::where('email', 'owner@ironhouse.test')->first();
            $coach = User::where('email', 'coach@ironhouse.test')->first();
            $service = app(ChallengeService::class);
            $defs = [
                [['en' => '30 Workouts in 60 Days', 'ar' => '30 تمريناً في 60 يوماً'], ['en' => 'Complete 30 workouts before the deadline.', 'ar' => 'أكمل 30 تمريناً قبل الموعد النهائي.'], 'workouts_completed', 30, now()->subDays(20), now()->addDays(40), 300, 'public', $owner],
                [['en' => 'December Consistency', 'ar' => 'التزام ديسمبر'], ['en' => 'Log 20 completed habits during December.', 'ar' => 'سجّل 20 عادة مكتملة خلال ديسمبر.'], 'habit_logs', 20, now()->startOfMonth(), now()->endOfMonth(), 150, 'public', $coach],
            ];
            foreach ($defs as [$name, $desc, $metric, $target, $start, $end, $reward, $vis, $creator]) {
                $c = Challenge::where('name->en', $name['en'])->first() ?? Challenge::create([
                    'name' => $name, 'description' => $desc, 'metric' => $metric, 'target_value' => $target,
                    'starts_at' => $start, 'ends_at' => $end, 'points_reward' => $reward, 'visibility' => $vis,
                    'status' => 'active', 'created_by' => $creator?->id,
                ]);
                foreach ($players->take(6) as $p) {
                    ChallengeParticipant::firstOrCreate(['challenge_id' => $c->id, 'player_id' => $p->id], ['gym_id' => $gym->id, 'joined_at' => $start->copy()->addDay()]);
                }
                $service->refresh($c);
            }

            $evaluator = app(BadgeEvaluator::class);
            foreach ($players as $p) {
                try {
                    $evaluator->evaluate($p);
                } catch (\Throwable) {
                    // demo only
                }
            }
        });
    }

    /** Award points for existing activity of other modules (only for tables that exist). */
    private function replayHistory($players): void
    {
        $points = app(PointsService::class);
        $ids = $players->pluck('id')->all();
        $byId = $players->keyBy('id');
        $sources = [
            ['workout_logs', 'workout.completed', 'workout_log', fn ($q) => Schema::hasColumn('workout_logs', 'status') ? $q->where('status', 'completed') : $q],
            ['personal_records', 'pr.created', 'personal_record', fn ($q) => $q],
            ['check_ins', 'checkin.submitted', 'check_in', fn ($q) => Schema::hasColumn('check_ins', 'submitted_at') ? $q->whereNotNull('submitted_at') : $q],
            ['habit_logs', 'habit.logged', 'habit_log', fn ($q) => Schema::hasColumn('habit_logs', 'completed') ? $q->where('completed', true) : $q],
        ];
        foreach ($sources as [$table, $event, $type, $constraint]) {
            if (! Schema::hasTable($table)) {
                continue;
            }
            $constraint(DB::table($table)->whereIn('player_id', $ids))->orderBy('id')->select(['id', 'player_id'])
                ->chunk(500, function ($rows) use ($points, $event, $type, $byId) {
                    foreach ($rows as $row) {
                        if ($player = $byId->get($row->player_id)) {
                            $rule = $points->ruleFor($event, (int) $player->gym_id);
                            if ($rule && $rule->is_active) {
                                $points->grant($player, $rule->points, $rule->xp, $event, $type, (int) $row->id, null, $rule->id, null, false);
                            }
                        }
                    }
                });
        }
    }
}
