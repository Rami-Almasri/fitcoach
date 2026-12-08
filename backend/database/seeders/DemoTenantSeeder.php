<?php

namespace Database\Seeders;

use App\Models\Coach;
use App\Models\ExperienceLevel;
use App\Models\Gym;
use App\Models\Player;
use App\Models\PlayerGoal;
use App\Models\TrainingGoal;
use App\Models\User;
use App\Services\Gyms\GymProvisioningService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * DEVELOPMENT DEMO DATA ONLY (never run in production): super admin, two gyms, coaches, players.
 * All demo passwords: "password".
 */
class DemoTenantSeeder extends Seeder
{
    public const PASSWORD = 'password';

    public function run(GymProvisioningService $provisioner, TenantContext $tenant): void
    {
        User::firstOrCreate(['email' => 'admin@fitcoach.test'], [
            'first_name' => 'Platform', 'last_name' => 'Admin', 'password' => self::PASSWORD,
        ])->forceFill(['is_super_admin' => true, 'email_verified_at' => now()])->save();

        $iron = $this->gym($provisioner, [
            'name' => 'Iron House Fitness',
            'slug' => 'iron-house',
            'description' => ['en' => 'Strength-first coaching gym with expert coaches and data-driven programming.', 'ar' => 'نادٍ متخصص في تدريب القوة مع مدربين خبراء وبرامج مبنية على البيانات.'],
            'email' => 'hello@ironhouse.test',
            'phone' => '+971 4 555 0101',
            'address' => '12 Al Wasl Road',
            'city' => 'Dubai',
            'country' => 'AE',
            'website' => 'https://ironhouse.test',
            'timezone' => 'Asia/Dubai',
            'currency' => 'AED',
            'locale' => 'en',
            'social_links' => ['instagram' => 'https://instagram.com/ironhouse', 'facebook' => 'https://facebook.com/ironhouse', 'tiktok' => null, 'whatsapp' => '+97145550101'],
            'business_hours' => ['mon' => ['05:30', '23:00'], 'tue' => ['05:30', '23:00'], 'wed' => ['05:30', '23:00'], 'thu' => ['05:30', '23:00'], 'fri' => ['07:00', '22:00'], 'sat' => ['07:00', '22:00'], 'sun' => ['08:00', '20:00']],
            'branding' => ['app_name' => 'Iron House', 'primary_color' => '#C8FF3D', 'secondary_color' => '#7C5CFF', 'accent_color' => '#FF6B4A', 'default_theme' => 'dark'],
            'status' => 'active',
        ], ['first_name' => 'Sara', 'last_name' => 'Haddad', 'email' => 'owner@ironhouse.test']);

        $pulse = $this->gym($provisioner, [
            'name' => 'Pulse Athletics',
            'slug' => 'pulse-athletics',
            'description' => ['en' => 'Performance training studio.', 'ar' => 'استوديو تدريب للأداء الرياضي.'],
            'email' => 'team@pulse.test',
            'city' => 'Riyadh',
            'country' => 'SA',
            'timezone' => 'Asia/Riyadh',
            'currency' => 'SAR',
            'locale' => 'ar',
            'branding' => ['app_name' => 'Pulse', 'primary_color' => '#2EC5FF', 'secondary_color' => '#FF4DA6', 'default_theme' => 'light'],
            'status' => 'active',
        ], ['first_name' => 'Omar', 'last_name' => 'Fahad', 'email' => 'owner@pulse.test']);

        // Showcase gym: switch on the optional modules that are off by default.
        features()->setForGym($iron->id, ['marketplace' => true, 'classes' => true]);

        $tenant->runAs($iron->id, function () use ($provisioner, $iron) {
            $alex = $this->coach($provisioner, $iron, [
                'first_name' => 'Alex', 'last_name' => 'Morgan', 'email' => 'coach@ironhouse.test',
                'bio' => ['en' => 'Strength & hypertrophy coach. Former national-level powerlifter helping busy professionals get strong.', 'ar' => 'مدرب قوة وتضخيم عضلي. رباع سابق على المستوى الوطني يساعد المحترفين المشغولين على اكتساب القوة.'],
                'specialization' => ['en' => 'Strength & Hypertrophy', 'ar' => 'القوة والتضخيم العضلي'],
                'certifications' => [['name' => 'NSCA-CSCS', 'issuer' => 'NSCA', 'year' => 2016], ['name' => 'Precision Nutrition L1', 'issuer' => 'Precision Nutrition', 'year' => 2019]],
                'years_experience' => 9,
            ]);
            $layla = $this->coach($provisioner, $iron, [
                'first_name' => 'Layla', 'last_name' => 'Nasser', 'email' => 'layla@ironhouse.test',
                'bio' => ['en' => 'Mobility and conditioning specialist focused on sustainable fat loss.', 'ar' => 'متخصصة في المرونة واللياقة مع التركيز على خسارة الدهون المستدامة.'],
                'specialization' => ['en' => 'Conditioning & Fat Loss', 'ar' => 'اللياقة وخسارة الدهون'],
                'certifications' => [['name' => 'ACE CPT', 'issuer' => 'ACE', 'year' => 2018]],
                'years_experience' => 6,
            ]);

            $levels = ExperienceLevel::pluck('id', 'slug');
            $goals = TrainingGoal::pluck('id', 'slug');

            $players = [
                ['Jordan', 'Reyes', 'player@ironhouse.test', 'male', 182, 84.5, 'intermediate', 'build-muscle', $alex],
                ['Maya', 'Khalil', 'maya@ironhouse.test', 'female', 165, 61.2, 'beginner', 'lose-fat', $alex],
                ['Ethan', 'Brooks', 'ethan@ironhouse.test', 'male', 178, 92.0, 'advanced', 'strength', $alex],
                ['Noor', 'Saleh', 'noor@ironhouse.test', 'female', 170, 66.8, 'intermediate', 'general-fitness', $alex],
                ['Liam', 'Carter', 'liam@ironhouse.test', 'male', 175, 78.3, 'beginner', 'endurance', $layla],
                ['Hana', 'Yousef', 'hana@ironhouse.test', 'female', 160, 58.4, 'intermediate', 'lose-fat', $layla],
                ['Karim', 'Aziz', 'karim@ironhouse.test', 'male', 185, 95.1, 'advanced', 'sport-performance', $layla],
                ['Sofia', 'Martins', 'sofia@ironhouse.test', 'female', 168, 63.0, 'beginner', 'build-muscle', null],
            ];
            foreach ($players as $i => [$first, $last, $email, $gender, $height, $weight, $level, $goal, $coach]) {
                $player = $this->player($provisioner, $iron, compact('first', 'last', 'email'), [
                    'coach_id' => $coach?->id,
                    'experience_level_id' => $levels[$level] ?? null,
                    'primary_goal_id' => $goals[$goal] ?? null,
                    'gender' => $gender,
                    'height_cm' => $height,
                    'weight_kg' => $weight,
                    'date_of_birth' => now()->subYears(22 + $i * 3)->subDays($i * 37)->toDateString(),
                    'start_date' => now()->subWeeks(16 - $i)->toDateString(),
                    'tags' => $i % 2 ? ['online'] : ['in-person'],
                ]);
                if ($player->wasRecentlyCreated) {
                    PlayerGoal::create([
                        'player_id' => $player->id,
                        'training_goal_id' => $goals[$goal] ?? null,
                        'title' => TrainingGoal::find($goals[$goal])?->getTranslation('name', 'en') ?? 'Goal',
                        'is_primary' => true,
                        'target_weight_kg' => $goal === 'lose-fat' ? $weight - 6 : ($goal === 'build-muscle' ? $weight + 4 : null),
                        'target_date' => now()->addMonths(4)->toDateString(),
                    ]);
                }
            }
        });

        $tenant->runAs($pulse->id, function () use ($provisioner, $pulse) {
            $coach = $this->coach($provisioner, $pulse, [
                'first_name' => 'Faisal', 'last_name' => 'Qahtani', 'email' => 'coach@pulse.test',
                'bio' => ['en' => 'Sports performance coach.', 'ar' => 'مدرب أداء رياضي.'],
                'specialization' => ['en' => 'Sports Performance', 'ar' => 'الأداء الرياضي'],
                'certifications' => [], 'years_experience' => 5,
            ]);
            $this->player($provisioner, $pulse, ['first' => 'Reem', 'last' => 'Alotaibi', 'email' => 'player@pulse.test'], [
                'coach_id' => $coach->id, 'gender' => 'female', 'height_cm' => 163, 'weight_kg' => 57.5,
                'start_date' => now()->subWeeks(6)->toDateString(),
            ]);
        });
    }

    private function gym(GymProvisioningService $provisioner, array $attrs, array $owner): Gym
    {
        $gym = Gym::where('slug', $attrs['slug'])->first();
        if ($gym) {
            return $gym;
        }

        return $provisioner->provision($attrs, $owner + ['password' => self::PASSWORD]);
    }

    private function user(Gym $gym, array $data): User
    {
        $user = User::firstOrCreate(['email' => $data['email']], [
            'gym_id' => $gym->id,
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'password' => self::PASSWORD,
            'locale' => $gym->locale,
            'timezone' => $gym->timezone,
        ]);
        $user->forceFill(['email_verified_at' => $user->email_verified_at ?? now()])->saveQuietly();

        return $user;
    }

    private function coach(GymProvisioningService $provisioner, Gym $gym, array $data): Coach
    {
        $user = $this->user($gym, $data);
        $user->syncRoles([$provisioner->roleFor($gym, 'general.default_coach_role')]);

        return Coach::firstOrCreate(['user_id' => $user->id], [
            'gym_id' => $gym->id,
            'slug' => Str::slug($data['first_name'].' '.$data['last_name']),
            'bio' => $data['bio'],
            'specialization' => $data['specialization'],
            'certifications' => $data['certifications'],
            'years_experience' => $data['years_experience'],
            'hire_date' => now()->subYears(2)->toDateString(),
            'is_public' => true,
            'availability' => ['mon' => [['07:00', '12:00'], ['16:00', '20:00']], 'tue' => [['07:00', '12:00']], 'wed' => [['07:00', '12:00'], ['16:00', '20:00']], 'thu' => [['16:00', '20:00']], 'sat' => [['09:00', '13:00']]],
            'social_links' => ['instagram' => 'https://instagram.com/'.Str::slug($data['first_name'])],
        ]);
    }

    private function player(GymProvisioningService $provisioner, Gym $gym, array $names, array $attrs): Player
    {
        $user = $this->user($gym, ['first_name' => $names['first'], 'last_name' => $names['last'], 'email' => $names['email']]);
        $user->syncRoles([$provisioner->roleFor($gym, 'general.default_player_role')]);

        return Player::firstOrCreate(['user_id' => $user->id], $attrs + [
            'gym_id' => $gym->id,
            'status' => 'active',
            'onboarded_at' => now(),
            'consented_at' => now(),
            'last_activity_at' => now()->subHours(rand(1, 120)),
        ]);
    }
}
