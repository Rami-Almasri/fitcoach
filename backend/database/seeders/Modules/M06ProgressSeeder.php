<?php

namespace Database\Seeders\Modules;

use App\Models\Appointment;
use App\Models\AppointmentType;
use App\Models\CheckIn;
use App\Models\CheckInAnswer;
use App\Models\CheckInAssignment;
use App\Models\CheckInForm;
use App\Models\ClassBooking;
use App\Models\ClassSession;
use App\Models\Coach;
use App\Models\DailyMetric;
use App\Models\Gym;
use App\Models\GymClass;
use App\Models\Habit;
use App\Models\HabitAssignment;
use App\Models\HabitLog;
use App\Models\MeasurementType;
use App\Models\NotificationTemplate;
use App\Models\Player;
use App\Models\PlayerMeasurement;
use App\Models\RecoveryLog;
use App\Models\User;
use App\Support\Tenancy\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

/**
 * Progress & coach tools: catalogue (measurement types, appointment types, notification templates)
 * always; Iron House demo data outside production. Idempotent.
 */
class M06ProgressSeeder extends Seeder
{
    public function run(): void
    {
        $this->seedMeasurementTypes();
        $this->seedAppointmentTypes();
        $this->seedNotificationTemplates();

        if (app()->isProduction()) {
            return;
        }
        $gym = Gym::where('slug', 'iron-house')->first();
        if (! $gym) {
            return;
        }
        app(TenantContext::class)->runAs($gym->id, fn () => $this->seedDemo($gym));
    }

    public function seedMeasurementTypes(): void
    {
        $types = [
            ['body-weight', 'Body Weight', 'وزن الجسم', 'weight'],
            ['body-fat', 'Body Fat %', 'نسبة الدهون %', 'percent'],
            ['chest', 'Chest', 'الصدر', 'length'],
            ['waist', 'Waist', 'الخصر', 'length'],
            ['hips', 'Hips', 'الأرداف', 'length'],
            ['neck', 'Neck', 'الرقبة', 'length'],
            ['shoulders', 'Shoulders', 'الأكتاف', 'length'],
            ['right-arm', 'Right Arm', 'الذراع الأيمن', 'length'],
            ['left-arm', 'Left Arm', 'الذراع الأيسر', 'length'],
            ['right-thigh', 'Right Thigh', 'الفخذ الأيمن', 'length'],
            ['left-thigh', 'Left Thigh', 'الفخذ الأيسر', 'length'],
            ['right-calf', 'Right Calf', 'السمانة اليمنى', 'length'],
            ['left-calf', 'Left Calf', 'السمانة اليسرى', 'length'],
        ];
        foreach ($types as $i => [$slug, $en, $ar, $kind]) {
            MeasurementType::withoutGymScope()->updateOrCreate(['gym_id' => null, 'slug' => $slug], [
                'name' => ['en' => $en, 'ar' => $ar], 'unit_kind' => $kind,
                'default_unit' => MeasurementType::CANONICAL_UNITS[$kind], 'sort_order' => $i + 1, 'is_active' => true,
            ]);
        }
    }

    public function seedAppointmentTypes(): void
    {
        foreach ([
            ['pt-session', 'PT Session', 'جلسة تدريب شخصي', 60, '#7C5CFF'],
            ['assessment', 'Assessment', 'تقييم', 45, '#2EC5FF'],
            ['consultation', 'Consultation', 'استشارة', 30, '#FFB020'],
            ['check-in-call', 'Check-in Call', 'مكالمة متابعة', 15, '#22C55E'],
        ] as $i => [$slug, $en, $ar, $minutes, $color]) {
            AppointmentType::withoutGymScope()->updateOrCreate(['gym_id' => null, 'slug' => $slug], [
                'name' => ['en' => $en, 'ar' => $ar], 'duration_minutes' => $minutes, 'color' => $color,
                'is_active' => true, 'sort_order' => $i + 1,
            ]);
        }
    }

    public static function notificationTemplates(): array
    {
        return [
            'checkin.due' => [
                'title' => ['en' => 'Check-in due: {{form_name}}', 'ar' => 'موعد المتابعة: {{form_name}}'],
                'body' => ['en' => 'Hi {{player_name}}, your check-in "{{form_name}}" is due on {{due_date}}.', 'ar' => 'مرحباً {{player_name}}، موعد متابعتك "{{form_name}}" بتاريخ {{due_date}}.'],
                'vars' => ['player_name', 'form_name', 'due_date', 'check_in_id'], 'url' => '/player/check-ins/{{check_in_id}}',
            ],
            'checkin.submitted' => [
                'title' => ['en' => '{{player_name}} submitted a check-in', 'ar' => 'أرسل {{player_name}} متابعة'],
                'body' => ['en' => '{{player_name}} completed "{{form_name}}". Review it when you have a moment.', 'ar' => 'أكمل {{player_name}} "{{form_name}}". راجعها عندما يتسنى لك ذلك.'],
                'vars' => ['player_name', 'form_name', 'check_in_id'], 'url' => '/coach/check-ins/{{check_in_id}}',
            ],
            'checkin.reviewed' => [
                'title' => ['en' => 'Your check-in was reviewed', 'ar' => 'تمت مراجعة متابعتك'],
                'body' => ['en' => '{{coach_name}} left feedback on "{{form_name}}".', 'ar' => 'ترك {{coach_name}} ملاحظات على "{{form_name}}".'],
                'vars' => ['player_name', 'form_name', 'coach_name', 'check_in_id'], 'url' => '/player/check-ins/{{check_in_id}}',
            ],
            'appointment.booked' => [
                'title' => ['en' => 'Appointment booked', 'ar' => 'تم حجز موعد'],
                'body' => ['en' => '{{appointment_type}} on {{starts_at}} ({{coach_name}} / {{player_name}}).', 'ar' => '{{appointment_type}} بتاريخ {{starts_at}} ({{coach_name}} / {{player_name}}).'],
                'vars' => ['coach_name', 'player_name', 'appointment_type', 'starts_at', 'appointment_id'], 'url' => '/appointments/{{appointment_id}}',
            ],
            'appointment.cancelled' => [
                'title' => ['en' => 'Appointment cancelled', 'ar' => 'تم إلغاء الموعد'],
                'body' => ['en' => 'The {{appointment_type}} on {{starts_at}} was cancelled. {{reason}}', 'ar' => 'تم إلغاء {{appointment_type}} بتاريخ {{starts_at}}. {{reason}}'],
                'vars' => ['coach_name', 'player_name', 'appointment_type', 'starts_at', 'reason', 'appointment_id'], 'url' => '/appointments/{{appointment_id}}',
            ],
            'class.booked' => [
                'title' => ['en' => 'You are booked: {{class_name}}', 'ar' => 'تم حجزك: {{class_name}}'],
                'body' => ['en' => 'See you at {{class_name}} on {{starts_at}}.', 'ar' => 'نراك في {{class_name}} بتاريخ {{starts_at}}.'],
                'vars' => ['player_name', 'class_name', 'starts_at'], 'url' => '/player/classes',
            ],
        ];
    }

    public function seedNotificationTemplates(): void
    {
        foreach (self::notificationTemplates() as $event => $t) {
            foreach (['in_app', 'mail'] as $channel) {
                $exists = NotificationTemplate::withoutGymScope()->whereNull('gym_id')->where('event', $event)->where('channel', $channel)->exists();
                if ($exists) {
                    continue; // never overwrite admin edits
                }
                NotificationTemplate::withoutGymScope()->create([
                    'gym_id' => null, 'event' => $event, 'channel' => $channel, 'title' => $t['title'], 'body' => $t['body'],
                    'variables' => $t['vars'], 'action_url' => $t['url'], 'is_active' => true,
                ]);
            }
        }
    }

    // ------------------------------------------------------------------ demo

    private function seedDemo(Gym $gym): void
    {
        $alexUser = User::where('email', 'coach@ironhouse.test')->first();
        $alex = $alexUser ? Coach::where('user_id', $alexUser->id)->first() : null;
        if (! $alex) {
            return;
        }
        $players = Player::where('coach_id', $alex->id)->with('user')->get();
        $byEmail = $players->keyBy(fn ($p) => $p->user?->email);
        $tz = $gym->timezone ?: 'UTC';
        $today = CarbonImmutable::now($tz)->startOfDay();
        mt_srand(606);

        // Measurements: 12 weeks of body weight + waist for Jordan & Maya
        $weight = MeasurementType::withoutGymScope()->whereNull('gym_id')->where('slug', 'body-weight')->first();
        $waist = MeasurementType::withoutGymScope()->whereNull('gym_id')->where('slug', 'waist')->first();
        $trends = ['player@ironhouse.test' => [80.5, 0.33, 84.0, 0.05], 'maya@ironhouse.test' => [66.4, -0.45, 76.0, -0.4]];
        foreach ($trends as $email => [$w0, $wStep, $c0, $cStep]) {
            $p = $byEmail->get($email);
            if (! $p || ! $weight || ! $waist) {
                continue;
            }
            for ($wk = 12; $wk >= 0; $wk--) {
                $date = $today->subWeeks($wk)->toDateString();
                $i = 12 - $wk;
                foreach ([[$weight, round($w0 + $wStep * $i + (mt_rand(-3, 3) / 10), 1)], [$waist, round($c0 + $cStep * $i + (mt_rand(-2, 2) / 10), 1)]] as [$type, $value]) {
                    PlayerMeasurement::updateOrCreate(
                        ['player_id' => $p->id, 'measurement_type_id' => $type->id, 'measured_at' => $date],
                        ['gym_id' => $gym->id, 'value' => $value, 'unit' => $type->canonicalUnit(), 'recorded_by' => $alexUser->id]
                    );
                }
            }
            $latest = PlayerMeasurement::where('player_id', $p->id)->where('measurement_type_id', $weight->id)->orderByDesc('measured_at')->first();
            $p->forceFill(['weight_kg' => $latest->value])->save();
        }

        // Weekly check-in form
        $form = CheckInForm::where('created_by', $alexUser->id)->where('name->en', 'Weekly Check-in')->first()
            ?? CheckInForm::create([
                'created_by' => $alexUser->id,
                'name' => ['en' => 'Weekly Check-in', 'ar' => 'المتابعة الأسبوعية'],
                'description' => ['en' => 'A quick weekly review of recovery, training and nutrition.', 'ar' => 'مراجعة أسبوعية سريعة للاستشفاء والتدريب والتغذية.'],
                'frequency' => 'weekly', 'due_weekday' => 0, 'is_active' => true,
            ]);
        if (! $form->questions()->exists()) {
            $qs = [
                ['rating', ['en' => 'Sleep quality this week', 'ar' => 'جودة النوم هذا الأسبوع'], 1, 5, true, 'sleep'],
                ['scale', ['en' => 'Energy levels', 'ar' => 'مستوى الطاقة'], 1, 10, true, 'energy'],
                ['scale', ['en' => 'Stress levels', 'ar' => 'مستوى التوتر'], 1, 10, true, 'stress'],
                ['rating', ['en' => 'Training quality', 'ar' => 'جودة التدريب'], 1, 5, true, 'training_quality'],
                ['scale', ['en' => 'Nutrition adherence', 'ar' => 'الالتزام بالتغذية'], 1, 10, true, 'nutrition_adherence'],
                ['rating', ['en' => 'Muscle soreness', 'ar' => 'ألم العضلات'], 1, 5, false, 'soreness'],
                ['number', ['en' => 'Morning body weight (kg)', 'ar' => 'وزن الجسم الصباحي (كغ)'], 30, 300, false, 'weight'],
                ['photo', ['en' => 'Progress photo (front)', 'ar' => 'صورة التقدم (أمامية)'], null, null, false, null],
                ['textarea', ['en' => 'Anything else your coach should know?', 'ar' => 'هل هناك شيء آخر يجب أن يعرفه مدربك؟'], null, null, false, null],
            ];
            foreach ($qs as $i => [$type, $label, $min, $max, $req, $metric]) {
                $form->questions()->create(['type' => $type, 'label' => $label, 'min' => $min, 'max' => $max,
                    'is_required' => $req, 'order' => $i + 1, 'metric_key' => $metric]);
            }
        }
        $questions = $form->questions()->get();
        foreach ($players as $p) {
            $a = CheckInAssignment::updateOrCreate(['form_id' => $form->id, 'player_id' => $p->id], [
                'gym_id' => $gym->id, 'start_date' => $today->subWeeks(6)->toDateString(), 'active' => true, 'assigned_by' => $alexUser->id,
            ]);
            $nextSunday = $today->dayOfWeek === 0 ? $today : $today->next(CarbonImmutable::SUNDAY);
            for ($wk = 5; $wk >= 0; $wk--) {
                $due = CarbonImmutable::parse($nextSunday->subWeeks($wk + 1)->toDateString().' 23:59:59', $tz)->utc();
                $missed = $wk === 3 && $p->user?->email === 'noor@ironhouse.test';
                $checkIn = CheckIn::firstOrCreate(['assignment_id' => $a->id, 'due_at' => $due], [
                    'gym_id' => $gym->id, 'form_id' => $form->id, 'player_id' => $p->id,
                    'status' => $missed ? 'missed' : ($wk >= 2 ? 'reviewed' : 'submitted'),
                    'submitted_at' => $missed ? null : $due->subHours(mt_rand(2, 30)),
                    'coach_feedback' => ! $missed && $wk >= 2 ? 'Solid week — keep the consistency going.' : null,
                    'reviewed_by' => ! $missed && $wk >= 2 ? $alexUser->id : null,
                    'reviewed_at' => ! $missed && $wk >= 2 ? $due->addHours(10) : null,
                ]);
                if ($checkIn->wasRecentlyCreated && ! $missed) {
                    foreach ($questions as $q) {
                        $value = match ($q->type) {
                            'rating' => mt_rand(3, 5),
                            'scale' => mt_rand(5, 9),
                            'number' => $p->weight_kg ? round($p->weight_kg + mt_rand(-5, 5) / 10, 1) : null,
                            'textarea' => 'Felt good overall, hit all sessions.',
                            default => null,
                        };
                        if ($value !== null) {
                            CheckInAnswer::create(['check_in_id' => $checkIn->id, 'question_id' => $q->id, 'value' => $value]);
                        }
                    }
                }
            }
            $a->forceFill(['next_due_at' => CarbonImmutable::parse($nextSunday->toDateString().' 23:59:59', $tz)->utc()])->save();
            CheckIn::firstOrCreate(['assignment_id' => $a->id, 'due_at' => $a->next_due_at], [
                'gym_id' => $gym->id, 'form_id' => $form->id, 'player_id' => $p->id, 'status' => 'pending',
            ]);
        }

        // Habits with 3 weeks of logs
        $habitDefs = [
            [['en' => 'Drink water', 'ar' => 'شرب الماء'], 'water', '#2EC5FF', 3000, 'ml', 'water'],
            [['en' => 'Daily steps', 'ar' => 'الخطوات اليومية'], 'steps', '#22C55E', 10000, 'steps', 'steps'],
            [['en' => 'Sleep 8 hours', 'ar' => 'النوم 8 ساعات'], 'bedtime', '#7C5CFF', 8, 'hours', 'sleep'],
            [['en' => 'Stretching', 'ar' => 'تمارين الإطالة'], 'self_improvement', '#FFB020', 10, 'minutes', null],
        ];
        foreach ($habitDefs as [$name, $icon, $color, $target, $unit, $metric]) {
            $habit = Habit::where('name->en', $name['en'])->first() ?? Habit::create([
                'created_by' => $alexUser->id, 'name' => $name, 'icon' => $icon, 'color' => $color, 'frequency' => 'daily',
                'target_value' => $target, 'unit' => $unit, 'metric_key' => $metric, 'is_active' => true,
            ]);
            foreach ($players as $p) {
                $a = HabitAssignment::firstOrCreate(['habit_id' => $habit->id, 'player_id' => $p->id, 'active' => true], [
                    'gym_id' => $gym->id, 'start_date' => $today->subWeeks(3)->toDateString(), 'assigned_by' => $alexUser->id,
                ]);
                for ($d = 21; $d >= 1; $d--) {
                    if (mt_rand(1, 100) <= 18) {
                        continue; // some missed days
                    }
                    $value = round($target * mt_rand(70, 120) / 100, $unit === 'hours' ? 1 : 0);
                    HabitLog::firstOrCreate(['habit_assignment_id' => $a->id, 'log_date' => $today->subDays($d)->toDateString()], [
                        'gym_id' => $gym->id, 'player_id' => $p->id, 'value' => $value, 'completed' => $value >= $target,
                    ]);
                }
            }
        }

        // Recovery logs + steps (14 days)
        foreach ($players as $p) {
            for ($d = 14; $d >= 0; $d--) {
                $date = $today->subDays($d)->toDateString();
                RecoveryLog::firstOrCreate(['player_id' => $p->id, 'log_date' => $date], [
                    'gym_id' => $gym->id, 'sleep_hours' => mt_rand(55, 85) / 10, 'sleep_quality' => mt_rand(2, 5),
                    'soreness' => mt_rand(1, 4), 'fatigue' => mt_rand(1, 4), 'stress' => mt_rand(1, 4), 'mood' => mt_rand(3, 5),
                ]);
                DailyMetric::firstOrCreate(['player_id' => $p->id, 'date' => $date, 'metric' => 'steps', 'source' => 'manual'], [
                    'gym_id' => $gym->id, 'value' => mt_rand(5500, 13000),
                ]);
            }
        }

        // Appointments over the next 2 weeks (within Alex's availability)
        $types = AppointmentType::withoutGymScope()->whereNull('gym_id')->pluck('id', 'slug');
        $slots = [[1, 'mon', '08:00', 'pt-session'], [2, 'tue', '09:00', 'assessment'], [3, 'wed', '17:00', 'pt-session'],
            [4, 'thu', '18:00', 'consultation'], [8, 'mon', '10:00', 'check-in-call'], [10, 'wed', '08:00', 'pt-session']];
        foreach ($slots as $i => [$offsetHint, $dow, $time, $slug]) {
            $p = $players->values()->get($i % max(1, $players->count()));
            if (! $p) {
                break;
            }
            $day = $today->next(['mon' => 1, 'tue' => 2, 'wed' => 3, 'thu' => 4][$dow])->addWeeks($offsetHint > 7 ? 1 : 0);
            $start = CarbonImmutable::parse($day->toDateString().' '.$time, $tz)->utc();
            $minutes = AppointmentType::withoutGymScope()->find($types[$slug] ?? 0)?->duration_minutes ?? 60;
            Appointment::firstOrCreate(['coach_id' => $alex->id, 'starts_at' => $start], [
                'gym_id' => $gym->id, 'player_id' => $p->id, 'appointment_type_id' => $types[$slug] ?? null,
                'ends_at' => $start->addMinutes($minutes), 'location' => 'Studio A',
                'status' => $i % 2 ? 'confirmed' : 'scheduled', 'created_by' => $alexUser->id,
            ]);
        }

        // Gym classes with sessions & bookings
        $layla = Coach::whereHas('user', fn ($q) => $q->where('email', 'layla@ironhouse.test'))->first();
        $allPlayers = Player::with('user')->get();
        foreach ([
            [['en' => 'HIIT Express', 'ar' => 'هيت إكسبريس'], $layla?->id, 12, 45, '#FF6B4A', [1, 3], '18:30'],
            [['en' => 'Strength Foundations', 'ar' => 'أساسيات القوة'], $alex->id, 8, 60, '#7C5CFF', [6], '10:00'],
        ] as [$name, $coachId, $cap, $minutes, $color, $weekdays, $time]) {
            $class = GymClass::where('name->en', $name['en'])->first() ?? GymClass::create([
                'name' => $name, 'description' => ['en' => 'Small-group coached class.', 'ar' => 'حصة جماعية صغيرة بإشراف مدرب.'],
                'coach_id' => $coachId, 'capacity' => $cap, 'location' => 'Main Floor', 'duration_minutes' => $minutes, 'color' => $color, 'is_active' => true,
            ]);
            for ($d = 0; $d < 14; $d++) {
                $day = $today->addDays($d);
                if (! in_array($day->dayOfWeek, $weekdays, true)) {
                    continue;
                }
                $start = CarbonImmutable::parse($day->toDateString().' '.$time, $tz)->utc();
                if ($start->lte(now())) {
                    continue;
                }
                $session = ClassSession::firstOrCreate(['class_id' => $class->id, 'starts_at' => $start], [
                    'gym_id' => $gym->id, 'ends_at' => $start->addMinutes($minutes), 'status' => 'scheduled',
                ]);
                foreach ($allPlayers->take(min($cap, 5)) as $j => $p) {
                    ClassBooking::firstOrCreate(['session_id' => $session->id, 'player_id' => $p->id], [
                        'gym_id' => $gym->id, 'status' => 'booked', 'booked_at' => now()->subHours($j + 1),
                    ]);
                }
            }
        }
    }
}
