<?php

namespace Database\Seeders\Modules;

use App\Models\Exercise;
use App\Models\Gym;
use App\Models\NotificationTemplate;
use App\Models\Player;
use App\Models\Program;
use App\Models\ProgramAssignment;
use App\Models\ProgramWeek;
use App\Models\ScheduledWorkout;
use App\Models\TrainingGoal;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutLog;
use App\Services\Training\ProgramAssignmentService;
use App\Services\Training\ProgramBuilderService;
use App\Services\Training\TrainingClock;
use App\Services\Training\WorkoutBuilderService;
use App\Services\Training\WorkoutLogService;
use App\Support\Tenancy\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Artisan;

/**
 * M04 Training.
 *  - Always: platform notification templates (en+ar, in_app+mail) for training events.
 *  - Demo (non-production): Iron House workout templates, 3 program templates, Jordan's hypertrophy assignment with
 *    ~3 weeks of realistic history (logged through the real services → PRs, compliance, suggestions), plus program
 *    assignments for 3 other players. Idempotent; skips gracefully when the exercise library is missing.
 */
class M04TrainingSeeder extends Seeder
{
    /** Exercise slug candidates (first existing wins). */
    private const SLUGS = [
        'bench' => ['barbell-bench-press', 'bench-press'],
        'incline' => ['incline-dumbbell-press', 'incline-barbell-bench-press'],
        'ohp' => ['overhead-press', 'seated-dumbbell-shoulder-press'],
        'lateral' => ['dumbbell-lateral-raise', 'lateral-raise'],
        'pushdown' => ['triceps-pushdown'],
        'oh_ext' => ['overhead-triceps-extension', 'skull-crusher'],
        'pullup' => ['pull-up', 'chin-up'],
        'row' => ['barbell-bent-over-row', 'barbell-row'],
        'pulldown' => ['lat-pulldown'],
        'cable_row' => ['seated-cable-row', 'one-arm-dumbbell-row'],
        'face_pull' => ['face-pull', 'rear-delt-fly'],
        'curl' => ['dumbbell-curl', 'barbell-curl'],
        'hammer' => ['hammer-curl'],
        'squat' => ['back-squat', 'front-squat'],
        'rdl' => ['romanian-deadlift'],
        'deadlift' => ['deadlift', 'trap-bar-deadlift'],
        'leg_press' => ['leg-press'],
        'lunge' => ['walking-lunge', 'reverse-lunge'],
        'hip_thrust' => ['hip-thrust', 'glute-bridge'],
        'leg_curl' => ['lying-leg-curl'],
        'calf' => ['standing-calf-raise', 'seated-calf-raise'],
        'goblet' => ['goblet-squat'],
        'pushup' => ['push-up', 'incline-push-up'],
        'plank' => ['plank'],
        'swing' => ['kettlebell-swing'],
        'rower' => ['rowing-machine'],
        'bike' => ['stationary-bike', 'treadmill-run'],
        'carry' => ['farmers-carry'],
        'box_jump' => ['box-jump'],
        'dead_bug' => ['dead-bug', 'hanging-leg-raise'],
    ];

    /** @var array<string,Exercise> */
    private array $ex = [];

    public function run(): void
    {
        $this->seedNotificationTemplates();

        if (app()->isProduction()) {
            return;
        }
        $gym = Gym::where('slug', 'iron-house')->first();
        if (! $gym) {
            $this->command?->warn('M04: Iron House gym not found — skipping training demo data.');

            return;
        }

        app(TenantContext::class)->runAs($gym->id, fn () => $this->seedDemo($gym));
    }

    // ------------------------------------------------------------------ notifications

    public static function notificationTemplates(): array
    {
        return [
            'workout.assigned' => [
                'vars' => ['player_name', 'workout_name', 'coach_name', 'date', 'scheduled_workout_id'],
                'url' => '/player/workouts/{{scheduled_workout_id}}',
                'title' => ['en' => 'New workout assigned', 'ar' => 'تم تعيين تمرين جديد'],
                'body' => [
                    'en' => '{{coach_name}} assigned you "{{workout_name}}" for {{date}}.',
                    'ar' => 'قام {{coach_name}} بتعيين تمرين "{{workout_name}}" لك بتاريخ {{date}}.',
                ],
            ],
            'workout.completed' => [
                'vars' => ['player_name', 'workout_name', 'duration_minutes', 'total_volume_kg', 'pr_count', 'player_id', 'workout_log_id'],
                'url' => '/coach/players/{{player_id}}/workout-logs/{{workout_log_id}}',
                'title' => ['en' => '{{player_name}} completed a workout', 'ar' => 'أكمل {{player_name}} تمريناً'],
                'body' => [
                    'en' => '{{player_name}} finished "{{workout_name}}" in {{duration_minutes}} min ({{total_volume_kg}} kg volume, {{pr_count}} PRs).',
                    'ar' => 'أنهى {{player_name}} تمرين "{{workout_name}}" خلال {{duration_minutes}} دقيقة (حجم {{total_volume_kg}} كغ، {{pr_count}} أرقام قياسية).',
                ],
            ],
            'pr.created' => [
                'vars' => ['player_name', 'exercise_name', 'record_type', 'value', 'unit', 'count', 'workout_log_id'],
                'url' => '/player/workout-logs/{{workout_log_id}}',
                'title' => ['en' => 'New personal record!', 'ar' => 'رقم قياسي شخصي جديد!'],
                'body' => [
                    'en' => 'You set {{count}} new PR(s) — including {{exercise_name}}: {{value}} {{unit}}.',
                    'ar' => 'حققت {{count}} رقماً قياسياً جديداً — منها {{exercise_name}}: {{value}} {{unit}}.',
                ],
            ],
            'program.assigned' => [
                'vars' => ['player_name', 'program_name', 'coach_name', 'start_date', 'assignment_id'],
                'url' => '/player/schedule',
                'title' => ['en' => 'New program: {{program_name}}', 'ar' => 'برنامج جديد: {{program_name}}'],
                'body' => [
                    'en' => '{{coach_name}} assigned you "{{program_name}}" starting {{start_date}}.',
                    'ar' => 'قام {{coach_name}} بتعيين برنامج "{{program_name}}" لك ابتداءً من {{start_date}}.',
                ],
            ],
        ];
    }

    public function seedNotificationTemplates(): void
    {
        foreach (self::notificationTemplates() as $event => $t) {
            foreach (['in_app', 'mail'] as $channel) {
                $existing = NotificationTemplate::withoutGymScope()->whereNull('gym_id')
                    ->where('event', $event)->where('channel', $channel)->first();
                if ($existing) {
                    continue; // never overwrite admin edits
                }
                NotificationTemplate::withoutGymScope()->create([
                    'gym_id' => null, 'event' => $event, 'channel' => $channel,
                    'title' => $t['title'], 'body' => $t['body'], 'variables' => $t['vars'],
                    'action_url' => $t['url'], 'is_active' => true,
                ]);
            }
        }
    }

    // ------------------------------------------------------------------ demo

    private function seedDemo(Gym $gym): void
    {
        foreach (self::SLUGS as $key => $candidates) {
            $found = Exercise::whereIn('slug', $candidates)->get()->sortBy(fn ($e) => array_search($e->slug, $candidates))->first();
            if ($found) {
                $this->ex[$key] = $found;
            }
        }
        if (count($this->ex) < 10) {
            $this->command?->warn('M04: exercise library not seeded (found '.count($this->ex).' exercises) — skipping training demo data.');

            return;
        }

        $owner = User::where('email', 'owner@ironhouse.test')->first();
        $alex = User::where('email', 'coach@ironhouse.test')->first();
        $layla = User::where('email', 'layla@ironhouse.test')->first();
        if (! $owner || ! $alex) {
            return;
        }

        $t = $this->templates($owner);
        $programs = $this->programs($owner, $t);

        $assign = app(ProgramAssignmentService::class);
        $clock = app(TrainingClock::class);

        // Jordan: hypertrophy started ~3 weeks ago (Monday) with realistic history.
        $jordan = $this->player('player@ironhouse.test');
        if ($jordan && ! ProgramAssignment::where('player_id', $jordan->id)->exists()) {
            $today = CarbonImmutable::parse($clock->today($jordan));
            $start = $today->subWeeks(3)->startOfWeek(CarbonImmutable::MONDAY)->toDateString();
            $result = $assign->assign($programs['hypertrophy'], $jordan, $start, $alex, null, 'Focus on controlled tempo and full range of motion.', false);
            $this->simulateHistory($jordan, $result['assignment'], $today);
        }

        // Three more players with fresh assignments.
        $others = [
            ['maya@ironhouse.test', 'beginner', $alex],
            ['ethan@ironhouse.test', 'fat_loss', $alex],
            ['liam@ironhouse.test', 'beginner', $layla ?? $alex],
        ];
        foreach ($others as [$email, $key, $coach]) {
            $p = $this->player($email);
            if (! $p || ProgramAssignment::where('player_id', $p->id)->exists()) {
                continue;
            }
            $start = CarbonImmutable::parse($clock->today($p))->startOfWeek(CarbonImmutable::MONDAY)->toDateString();
            $assign->assign($programs[$key], $p, $start, $coach, null, null, false);
        }

        Artisan::call('training:mark-missed', ['--gym' => $gym->id]);
        $this->command?->info('M04 training demo data seeded.');
    }

    private function player(string $email): ?Player
    {
        $user = User::where('email', $email)->first();

        return $user ? Player::with('user')->where('user_id', $user->id)->first() : null;
    }

    private function goal(array $slugs): ?int
    {
        return TrainingGoal::whereIn('slug', $slugs)->value('id');
    }

    /**
     * Prescription line: [key, sets, [minReps, maxReps], weight, opts]. Fields adapt to the exercise tracking_type.
     */
    private function line(string $key, int $sets, array $reps, ?float $weight, array $opts = []): ?array
    {
        $e = $this->ex[$key] ?? null;
        if (! $e) {
            return null;
        }
        $rows = [];
        if (($opts['warmup'] ?? false) && $e->tracking_type === 'weight_reps' && $weight) {
            $rows[] = ['set_type' => 'warmup', 'reps' => 8, 'weight_kg' => round($weight * 0.5 / 2.5) * 2.5];
        }
        for ($i = 0; $i < $sets; $i++) {
            $rows[] = match ($e->tracking_type) {
                'weight_reps' => ['set_type' => 'working', 'min_reps' => $reps[0], 'max_reps' => $reps[1], 'weight_kg' => $weight, 'rpe' => $opts['rpe'] ?? 8],
                'reps' => ['set_type' => 'working', 'min_reps' => $reps[0], 'max_reps' => $reps[1]],
                'time' => ['set_type' => 'working', 'duration_seconds' => $opts['duration'] ?? 45],
                'distance' => ['set_type' => 'working', 'distance_m' => $opts['distance'] ?? 500],
                'distance_time' => ['set_type' => 'working', 'distance_m' => $opts['distance'] ?? 500, 'duration_seconds' => $opts['duration'] ?? 180],
                'weight_time' => ['set_type' => 'working', 'weight_kg' => $weight, 'duration_seconds' => $opts['duration'] ?? 40],
                default => ['set_type' => 'working'],
            };
        }

        return array_filter([
            'exercise_id' => $e->id,
            'group_key' => $opts['group'] ?? null,
            'rest_seconds' => $opts['rest'] ?? null,
            'tempo' => $opts['tempo'] ?? null,
            'coach_instructions' => $opts['cue'] ?? null,
            'sets' => $rows,
        ], fn ($v) => $v !== null);
    }

    private function template(User $by, string $en, string $ar, string $category, array $lines, array $attrs = [], array $groups = []): Workout
    {
        $existing = Workout::library()->where('is_template', true)->where('name->en', $en)->first();
        if ($existing) {
            return $existing;
        }
        $lines = array_values(array_filter($lines));
        $usedGroups = collect($lines)->pluck('group_key')->filter()->unique()->all();

        return app(WorkoutBuilderService::class)->create(array_merge([
            'name' => ['en' => $en, 'ar' => $ar],
            'is_template' => true,
            'template_category' => $category,
            'status' => 'active',
            'groups' => array_values(array_filter($groups, fn ($g) => in_array($g['key'], $usedGroups, true))),
            'exercises' => $lines,
        ], $attrs), $by, ['program_id' => null, 'player_id' => null, 'is_template' => true]);
    }

    private function templates(User $by): array
    {
        $muscle = $this->goal(['build-muscle']);
        $strength = $this->goal(['build-strength', 'increase-strength', 'strength']);
        $fat = $this->goal(['lose-fat', 'fat-loss', 'weight-loss']);

        return [
            'push' => $this->template($by, 'Push A', 'دفع A', 'hypertrophy', [
                $this->line('bench', 4, [6, 10], 70, ['warmup' => true, 'rest' => 150, 'tempo' => '3-1-1-0', 'cue' => 'Pause 1s on the chest.']),
                $this->line('incline', 3, [8, 12], 24, ['rest' => 120]),
                $this->line('ohp', 3, [8, 10], 42.5, ['rest' => 120]),
                $this->line('lateral', 3, [12, 15], 8, ['group' => 'A', 'rest' => 0]),
                $this->line('pushdown', 3, [10, 12], 25, ['group' => 'A', 'rest' => 75]),
            ], ['difficulty' => 'intermediate', 'estimated_duration_minutes' => 60, 'goal_id' => $muscle,
                'description' => ['en' => 'Chest, shoulders and triceps.', 'ar' => 'الصدر والأكتاف والعضلة الثلاثية.']],
                [['key' => 'A', 'type' => 'superset', 'rounds' => 3, 'rest_seconds' => 75]]),
            'pull' => $this->template($by, 'Pull A', 'سحب A', 'hypertrophy', [
                $this->line('pullup', 3, [6, 10], null, ['rest' => 120]),
                $this->line('row', 4, [8, 10], 60, ['warmup' => true, 'rest' => 120]),
                $this->line('pulldown', 3, [10, 12], 55, ['rest' => 90]),
                $this->line('face_pull', 3, [12, 15], 20, ['group' => 'A', 'rest' => 0]),
                $this->line('curl', 3, [10, 12], 12, ['group' => 'A', 'rest' => 75]),
            ], ['difficulty' => 'intermediate', 'estimated_duration_minutes' => 55, 'goal_id' => $muscle,
                'description' => ['en' => 'Back, rear delts and biceps.', 'ar' => 'الظهر والكتف الخلفي والعضلة الثنائية.']],
                [['key' => 'A', 'type' => 'superset', 'rounds' => 3, 'rest_seconds' => 75]]),
            'legs' => $this->template($by, 'Legs A', 'أرجل A', 'hypertrophy', [
                $this->line('squat', 4, [6, 8], 90, ['warmup' => true, 'rest' => 180, 'cue' => 'Brace hard, hit depth.']),
                $this->line('rdl', 3, [8, 10], 80, ['rest' => 150]),
                $this->line('leg_press', 3, [10, 12], 140, ['rest' => 120]),
                $this->line('leg_curl', 3, [10, 12], 35, ['rest' => 90]),
                $this->line('calf', 3, [12, 15], 60, ['rest' => 60]),
                $this->line('plank', 3, [1, 1], null, ['duration' => 45, 'rest' => 45]),
            ], ['difficulty' => 'intermediate', 'estimated_duration_minutes' => 65, 'goal_id' => $muscle,
                'description' => ['en' => 'Quads, hamstrings, glutes and core.', 'ar' => 'الفخذ الأمامي والخلفي والأرداف والجذع.']]),
            'upper' => $this->template($by, 'Upper', 'الجزء العلوي', 'upper_lower', [
                $this->line('bench', 3, [8, 10], 65, ['warmup' => true, 'rest' => 120]),
                $this->line('cable_row', 3, [10, 12], 55, ['rest' => 90]),
                $this->line('ohp', 3, [8, 10], 40, ['rest' => 90]),
                $this->line('pulldown', 3, [10, 12], 52.5, ['rest' => 90]),
                $this->line('hammer', 2, [10, 12], 12, ['group' => 'A', 'rest' => 0]),
                $this->line('oh_ext', 2, [10, 12], 20, ['group' => 'A', 'rest' => 60]),
            ], ['difficulty' => 'intermediate', 'estimated_duration_minutes' => 55, 'goal_id' => $muscle],
                [['key' => 'A', 'type' => 'superset', 'rounds' => 2, 'rest_seconds' => 60]]),
            'lower' => $this->template($by, 'Lower', 'الجزء السفلي', 'upper_lower', [
                $this->line('deadlift', 3, [4, 6], 110, ['warmup' => true, 'rest' => 180]),
                $this->line('lunge', 3, [10, 12], 16, ['rest' => 90]),
                $this->line('hip_thrust', 3, [8, 12], 80, ['rest' => 90]),
                $this->line('calf', 3, [12, 15], 60, ['rest' => 60]),
                $this->line('dead_bug', 3, [10, 12], null, ['rest' => 45]),
            ], ['difficulty' => 'intermediate', 'estimated_duration_minutes' => 55, 'goal_id' => $strength ?? $muscle]),
            'full' => $this->template($by, 'Full Body Beginner', 'الجسم كامل للمبتدئين', 'beginner', [
                $this->line('goblet', 3, [10, 12], 16, ['rest' => 90, 'cue' => 'Chest up, elbows inside knees.']),
                $this->line('pushup', 3, [8, 12], null, ['group' => 'A', 'rest' => 0]),
                $this->line('cable_row', 3, [10, 12], 35, ['group' => 'A', 'rest' => 90]),
                $this->line('hip_thrust', 3, [10, 12], 40, ['rest' => 90]),
                $this->line('plank', 3, [1, 1], null, ['duration' => 30, 'rest' => 45]),
            ], ['difficulty' => 'beginner', 'estimated_duration_minutes' => 45, 'goal_id' => $strength ?? $muscle,
                'description' => ['en' => 'Simple full-body session with a superset.', 'ar' => 'جلسة بسيطة للجسم كامل مع سوبرسِت.']],
                [['key' => 'A', 'type' => 'superset', 'rounds' => 3, 'rest_seconds' => 90]]),
            'circuit' => $this->template($by, 'Metabolic Circuit', 'دائرة الأيض', 'conditioning', [
                $this->line('swing', 4, [15, 15], 16, ['group' => 'A']),
                $this->line('box_jump', 4, [8, 8], null, ['group' => 'A']),
                $this->line('carry', 4, [1, 1], 24, ['group' => 'A', 'duration' => 40]),
                $this->line('rower', 4, [1, 1], null, ['group' => 'A', 'distance' => 250, 'duration' => 60]),
                $this->line('bike', 1, [1, 1], null, ['distance' => 4000, 'duration' => 600]),
            ], ['difficulty' => 'intermediate', 'estimated_duration_minutes' => 40, 'goal_id' => $fat],
                [['key' => 'A', 'type' => 'circuit', 'rounds' => 4, 'rest_seconds' => 90, 'time_cap_seconds' => 1200]]),
        ];
    }

    private function programs(User $by, array $t): array
    {
        $builder = app(ProgramBuilderService::class);
        $make = function (string $en, string $ar, array $attrs, array $phaseNames, array $week1Days, callable $after) use ($by, $builder) {
            $existing = Program::where('is_template', true)->where('name->en', $en)->first();
            if ($existing) {
                return $existing;
            }
            $program = $builder->create(array_merge([
                'name' => ['en' => $en, 'ar' => $ar], 'is_template' => true,
                'phases' => array_map(fn ($n, $i) => ['name' => $n, 'weeks' => $i === 0 ? [['week_number' => 1, 'days' => $week1Days]] : []],
                    $phaseNames, array_keys($phaseNames)),
            ], $attrs), $by);
            $after($program, $program->phases()->get());
            $program->forceFill(['status' => 'published'])->save();

            return $program->fresh();
        };
        $day = fn (int $n, Workout $w, string $en, string $ar) => ['day_number' => $n, 'name' => ['en' => $en, 'ar' => $ar], 'workouts' => [['workout_id' => $w->id]]];
        $week = fn (Program $p, int $n) => ProgramWeek::where('program_id', $p->id)->where('week_number', $n)->firstOrFail();

        return [
            'hypertrophy' => $make('12-Week Hypertrophy', 'برنامج التضخيم 12 أسبوعاً', [
                'difficulty' => 'intermediate', 'goal_id' => $this->goal(['build-muscle']),
                'description' => ['en' => 'Four-day push/pull/legs/upper split in three phases with progressive overload and a final deload.',
                    'ar' => 'تقسيم أربعة أيام دفع/سحب/أرجل/علوي على ثلاث مراحل مع زيادة تدريجية للأحمال وأسبوع تخفيف نهائي.'],
                'progression_rules' => [
                    ['type' => 'rpe_cap', 'max_rpe' => 9.5, 'action' => 'hold'],
                    ['type' => 'repeat_on_fail'],
                    ['type' => 'double_progression', 'increase_kg' => 2.5, 'when' => 'all_sets_hit_max_reps'],
                ],
            ], [['en' => 'Accumulation', 'ar' => 'التراكم'], ['en' => 'Intensification', 'ar' => 'التكثيف'], ['en' => 'Peak & Deload', 'ar' => 'الذروة والتخفيف']],
                [$day(1, $t['push'], 'Push', 'دفع'), $day(2, $t['pull'], 'Pull', 'سحب'), ['day_number' => 3, 'is_rest_day' => true],
                    $day(4, $t['legs'], 'Legs', 'أرجل'), $day(5, $t['upper'], 'Upper', 'علوي')],
                function (Program $p, $phases) use ($builder, $by, $week) {
                    $builder->copyWeek($p, $week($p, 1), [2, 3, 4], 2.5, true, 0.5, $phases[0]->id);
                    $builder->copyWeek($p, $week($p, 4), [5, 6, 7, 8], 2.5, true, 0.5, $phases[1]->id);
                    $builder->copyWeek($p, $week($p, 8), [9, 10, 11], 2.5, true, 0.5, $phases[2]->id);
                    $builder->copyWeek($p, $week($p, 1), [12], -10, true, 0.5, $phases[2]->id);
                    ProgramWeek::where('program_id', $p->id)->where('week_number', 12)->update(['deload' => true, 'notes' => 'Deload: reduce load, keep technique crisp.']);
                }),
            'beginner' => $make('Beginner Strength 8 Weeks', 'قوة المبتدئين 8 أسابيع', [
                'difficulty' => 'beginner', 'goal_id' => $this->goal(['build-strength', 'increase-strength', 'strength']),
                'description' => ['en' => 'Three full-body sessions per week with simple linear progression.',
                    'ar' => 'ثلاث جلسات للجسم كامل أسبوعياً مع تدرج خطي بسيط.'],
                'progression_rules' => [['type' => 'repeat_on_fail'], ['type' => 'linear', 'increase_kg' => 2.5]],
            ], [['en' => 'Foundation', 'ar' => 'الأساس'], ['en' => 'Build', 'ar' => 'البناء']],
                [$day(1, $t['full'], 'Full body', 'الجسم كامل'), $day(3, $t['lower'], 'Lower', 'سفلي'), $day(5, $t['upper'], 'Upper', 'علوي')],
                function (Program $p, $phases) use ($builder, $week) {
                    $builder->copyWeek($p, $week($p, 1), [2, 3, 4], 2.5, true, 0.5, $phases[0]->id);
                    $builder->copyWeek($p, $week($p, 4), [5, 6, 7, 8], 2.5, true, 0.5, $phases[1]->id);
                }),
            'fat_loss' => $make('Fat Loss Conditioning 6 Weeks', 'برنامج حرق الدهون 6 أسابيع', [
                'difficulty' => 'intermediate', 'goal_id' => $this->goal(['lose-fat', 'fat-loss', 'weight-loss']),
                'description' => ['en' => 'Strength plus metabolic circuits to maximise energy expenditure.',
                    'ar' => 'تمارين قوة مع دوائر أيضية لزيادة استهلاك الطاقة.'],
                'progression_rules' => [['type' => 'rpe_cap', 'max_rpe' => 9, 'action' => 'hold'], ['type' => 'linear', 'increase_kg' => 2.5]],
            ], [['en' => 'Base', 'ar' => 'القاعدة'], ['en' => 'Burn', 'ar' => 'الحرق']],
                [$day(1, $t['full'], 'Strength', 'قوة'), $day(3, $t['circuit'], 'Circuit', 'دائرة'), $day(5, $t['lower'], 'Lower', 'سفلي'),
                    $day(6, $t['circuit'], 'Circuit', 'دائرة')],
                function (Program $p, $phases) use ($builder, $week) {
                    $builder->copyWeek($p, $week($p, 1), [2, 3], 0, true, 0.5, $phases[0]->id);
                    $builder->copyWeek($p, $week($p, 3), [4, 5, 6], 2.5, true, 0.5, $phases[1]->id);
                }),
        ];
    }

    /** Log past sessions through the real services (deterministic pseudo-randomness). */
    private function simulateHistory(Player $player, ProgramAssignment $assignment, CarbonImmutable $today): void
    {
        mt_srand(4242);
        $logs = app(WorkoutLogService::class);
        $past = ScheduledWorkout::where('program_assignment_id', $assignment->id)
            ->whereDate('scheduled_date', '<', $today->toDateString())
            ->orderBy('scheduled_date')->orderBy('order')->get();

        foreach ($past->values() as $i => $sw) {
            $roll = mt_rand(1, 100);
            if ($roll <= 10) {
                continue; // missed → marked by training:mark-missed
            }
            $partial = $roll <= 18;
            $startedAt = CarbonImmutable::parse($sw->scheduled_date->toDateString().' 17:30:00', app(TrainingClock::class)->timezoneFor($player))
                ->addMinutes(mt_rand(0, 90))->utc();
            $log = $logs->start($player, ['idempotency_key' => 'seed-sw-'.$sw->id, 'scheduled_workout_id' => $sw->id,
                'started_at' => $startedAt->toIso8601String()])['log'];
            if ($log->status !== 'in_progress') {
                continue;
            }
            $log->load(['exerciseLogs.workoutExercise.sets', 'exerciseLogs.exercise']);
            $minute = 0;
            foreach ($log->exerciseLogs as $k => $el) {
                if ($partial && $k >= 3) {
                    $logs->skip($log, $el);
                    continue;
                }
                $setNumber = 0;
                foreach ($el->workoutExercise?->sets ?? [] as $set) {
                    $minute += 3;
                    $tracking = $el->exercise->tracking_type;
                    $topReps = $set->max_reps ?? $set->reps ?? 10;
                    $minReps = $set->min_reps ?? $topReps;
                    // Early weeks hit the bottom of the range, later weeks reach the top.
                    $reps = $set->set_type === 'warmup' ? ($set->reps ?? 8) : min($topReps, $minReps + (int) floor($i / 3) + mt_rand(-1, 1));
                    $data = ['set_number' => ++$setNumber, 'set_type' => $set->set_type,
                        'completed_at' => $startedAt->addMinutes($minute)->toIso8601String()];
                    $data += match ($tracking) {
                        'weight_reps' => ['reps' => max(1, $reps), 'weight_kg' => $set->weight_kg ?? $set->min_weight_kg,
                            'rpe' => $set->set_type === 'warmup' ? null : (float) (mt_rand(15, 19) / 2)],
                        'reps' => ['reps' => max(1, $reps), 'rpe' => 8],
                        'time' => ['duration_seconds' => ($set->duration_seconds ?? 30) + 5 * (int) floor($i / 3)],
                        'distance' => ['distance_m' => $set->distance_m ?? 500],
                        'distance_time' => ['distance_m' => $set->distance_m ?? 500, 'duration_seconds' => max(30, ($set->duration_seconds ?? 120) - $i)],
                        'weight_time' => ['weight_kg' => $set->weight_kg, 'duration_seconds' => $set->duration_seconds ?? 30],
                        default => [],
                    };
                    $logs->upsertSet($log, $el, $data);
                }
            }
            $logs->complete($log, [
                'completed_at' => $startedAt->addMinutes(max(30, $minute + 5))->toIso8601String(),
                'rpe_session' => (float) (mt_rand(14, 18) / 2),
            ], false);
        }
    }
}
