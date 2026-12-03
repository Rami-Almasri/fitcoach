<?php

namespace Database\Seeders;

use App\Models\ExperienceLevel;
use App\Models\Feature;
use App\Models\Language;
use App\Models\TrainingGoal;
use Illuminate\Database\Seeder;

/** Platform catalogue data: languages, feature modules, shared lookups. Idempotent. */
class PlatformSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['code' => 'en', 'name' => 'English', 'native_name' => 'English', 'direction' => 'ltr', 'sort_order' => 0],
            ['code' => 'ar', 'name' => 'Arabic', 'native_name' => 'العربية', 'direction' => 'rtl', 'sort_order' => 1],
        ] as $lang) {
            Language::updateOrCreate(['code' => $lang['code']], $lang);
        }

        $features = [
            ['training', 'Training', 'التدريب', 'core', true],
            ['programs', 'Programs', 'البرامج', 'core', true],
            ['progress', 'Progress tracking', 'تتبع التقدم', 'core', true],
            ['checkins', 'Check-ins', 'المتابعات الدورية', 'coaching', true],
            ['habits', 'Habits', 'العادات', 'coaching', true],
            ['recovery', 'Recovery', 'الاستشفاء', 'coaching', true],
            ['calendar', 'Calendar & appointments', 'التقويم والمواعيد', 'coaching', true],
            ['messaging', 'Messaging', 'المراسلة', 'engagement', true],
            ['nutrition', 'Nutrition', 'التغذية', 'engagement', true],
            ['gamification', 'Gamification', 'التحفيز والنقاط', 'engagement', true],
            ['challenges', 'Challenges', 'التحديات', 'engagement', true],
            ['payments', 'Memberships & payments', 'الاشتراكات والمدفوعات', 'business', true],
            ['classes', 'Gym classes', 'الحصص الجماعية', 'business', false],
            ['marketplace', 'Program marketplace', 'متجر البرامج', 'business', false],
            ['cms', 'Public website', 'الموقع العام', 'content', true],
            ['wearables', 'Wearable integrations', 'تكامل الأجهزة القابلة للارتداء', 'integrations', false],
            ['ai', 'AI assistant', 'المساعد الذكي', 'integrations', false],
        ];
        foreach ($features as $i => [$key, $en, $ar, $group, $default]) {
            Feature::updateOrCreate(['key' => $key], [
                'name' => ['en' => $en, 'ar' => $ar],
                'group' => $group,
                'default_enabled' => $default,
                'is_active' => true,
                'sort_order' => $i,
            ]);
        }

        foreach ([
            ['beginner', 'Beginner', 'مبتدئ', 1],
            ['intermediate', 'Intermediate', 'متوسط', 2],
            ['advanced', 'Advanced', 'متقدم', 3],
            ['elite', 'Elite', 'نخبة', 4],
        ] as [$slug, $en, $ar, $rank]) {
            ExperienceLevel::withoutGymScope()->updateOrCreate(
                ['gym_id' => null, 'slug' => $slug],
                ['name' => ['en' => $en, 'ar' => $ar], 'rank' => $rank, 'sort_order' => $rank, 'is_active' => true]
            );
        }

        foreach ([
            ['build-muscle', 'Build muscle', 'بناء العضلات', 'fitness_center', '#7C5CFF'],
            ['lose-fat', 'Lose fat', 'خسارة الدهون', 'local_fire_department', '#FF6B4A'],
            ['strength', 'Strength', 'القوة', 'bolt', '#C8FF3D'],
            ['endurance', 'Endurance', 'التحمل', 'directions_run', '#2EC5FF'],
            ['general-fitness', 'General fitness', 'اللياقة العامة', 'favorite', '#2ED47A'],
            ['sport-performance', 'Sport performance', 'الأداء الرياضي', 'sports', '#FFB020'],
            ['competition-prep', 'Competition preparation', 'التحضير للمنافسات', 'emoji_events', '#FF4DA6'],
        ] as $i => [$slug, $en, $ar, $icon, $color]) {
            TrainingGoal::withoutGymScope()->updateOrCreate(
                ['gym_id' => null, 'slug' => $slug],
                ['name' => ['en' => $en, 'ar' => $ar], 'icon' => $icon, 'color' => $color, 'sort_order' => $i, 'is_active' => true]
            );
        }
    }
}
