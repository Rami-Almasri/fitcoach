<?php

namespace App\Services\Progress;

use App\Events\CheckInSubmitted;
use App\Models\CheckIn;
use App\Models\CheckInAnswer;
use App\Models\CheckInAssignment;
use App\Models\CheckInForm;
use App\Models\CheckInQuestion;
use App\Models\Gym;
use App\Models\MeasurementType;
use App\Models\Player;
use App\Models\RecoveryLog;
use App\Models\User;
use App\Services\Media\MediaService;
use App\Services\Notifications\NotificationService;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class CheckInService
{
    public function __construct(
        private MediaService $media,
        private NotificationService $notifications,
        private MeasurementService $measurements,
    ) {
    }

    // ------------------------------------------------------------------ scheduling

    /** First due date (gym-local) on/after $from for the form's frequency. */
    public function firstDueDate(CheckInForm $form, CarbonImmutable $from): CarbonImmutable
    {
        if ($form->due_weekday !== null && in_array($form->frequency, ['weekly', 'biweekly'], true)) {
            $d = $from;
            while ($d->dayOfWeek !== (int) $form->due_weekday) {
                $d = $d->addDay();
            }

            return $d;
        }

        return $from;
    }

    public function advance(CheckInForm $form, CarbonImmutable $date): ?CarbonImmutable
    {
        return match ($form->frequency) {
            'weekly' => $date->addWeek(),
            'biweekly' => $date->addWeeks(2),
            'monthly' => $date->addMonthNoOverflow(),
            'custom' => $date->addDays(max(1, (int) $form->custom_days)),
            default => null, // once
        };
    }

    /** End of the local due day, as a UTC instant. */
    public function dueInstant(CarbonImmutable $localDate, string $tz): CarbonImmutable
    {
        return CarbonImmutable::parse($localDate->toDateString().' 23:59:59', $tz)->utc();
    }

    /** @return Collection<int, CheckInAssignment> */
    public function assign(CheckInForm $form, Collection $players, ?string $startDate, User $actor): Collection
    {
        $tz = GymClock::tz();
        $start = $startDate ? CarbonImmutable::parse($startDate, $tz)->startOfDay() : GymClock::today();
        $first = $this->firstDueDate($form, $start);

        $assignments = DB::transaction(fn () => $players->map(fn (Player $p) => CheckInAssignment::updateOrCreate(
            ['form_id' => $form->id, 'player_id' => $p->id],
            ['gym_id' => $p->gym_id, 'start_date' => $start->toDateString(), 'next_due_at' => $this->dueInstant($first, $tz),
                'active' => true, 'assigned_by' => $actor->id]
        )));

        // Create check-ins that are already inside the lead window.
        $gym = tenant()->gym();
        if ($gym) {
            foreach ($assignments as $a) {
                $this->generateForAssignment($a->setRelation('form', $form), $gym, GymClock::now($gym));
            }
        }

        return $assignments;
    }

    /**
     * Daily/hourly job for one gym: create due check-ins, flag overdue/missed, send reminders.
     *
     * @return array{created:int, overdue:int, missed:int, reminded:int}
     */
    public function runForGym(Gym $gym, ?CarbonImmutable $now = null): array
    {
        $tz = GymClock::tz($gym);
        $now = ($now ?? CarbonImmutable::now())->setTimezone($tz);
        $stats = ['created' => 0, 'overdue' => 0, 'missed' => 0, 'reminded' => 0];

        CheckInAssignment::query()->where('gym_id', $gym->id)->where('active', true)->whereNotNull('next_due_at')
            ->whereHas('form', fn ($q) => $q->where('is_active', true))
            ->with('form')
            ->chunkById(200, function ($assignments) use ($gym, $now, &$stats) {
                foreach ($assignments as $a) {
                    $stats['created'] += $this->generateForAssignment($a, $gym, $now);
                }
            });

        $utcNow = $now->utc();
        $stats['overdue'] = CheckIn::where('gym_id', $gym->id)->where('status', 'pending')->where('due_at', '<', $utcNow)
            ->update(['status' => 'overdue']);
        $missedBefore = $utcNow->subDays((int) settings()->get('checkins.missed_after_days', 7, $gym->id));
        $stats['missed'] = CheckIn::where('gym_id', $gym->id)->where('status', 'overdue')->where('due_at', '<', $missedBefore)
            ->update(['status' => 'missed']);

        if ($now->hour >= (int) settings()->get('notifications.checkin_reminder_hour', 9, $gym->id)) {
            $endOfToday = CarbonImmutable::parse($now->toDateString().' 23:59:59', $tz)->utc();
            CheckIn::where('gym_id', $gym->id)->whereIn('status', CheckIn::OPEN)->whereNull('reminded_at')
                ->where('due_at', '<=', $endOfToday)
                ->with(['player.user', 'form'])
                ->chunkById(200, function ($checkIns) use (&$stats) {
                    foreach ($checkIns as $c) {
                        if ($c->player?->user) {
                            $this->notifications->notify($c->player->user, 'checkin.due', $this->vars($c), ['check_in_id' => $c->id]);
                            $stats['reminded']++;
                        }
                        $c->forceFill(['reminded_at' => now()])->save();
                    }
                });
        }

        return $stats;
    }

    public function generateForAssignment(CheckInAssignment $a, Gym $gym, CarbonImmutable $now): int
    {
        $tz = GymClock::tz($gym);
        $lead = (int) settings()->get('checkins.lead_days', 2, $gym->id);
        $today = $now->setTimezone($tz)->startOfDay();
        $created = 0;

        for ($i = 0; $i < 12 && $a->next_due_at; $i++) {
            $dueLocal = CarbonImmutable::parse($a->next_due_at)->setTimezone($tz)->startOfDay();
            if ($dueLocal->subDays($lead)->gt($today)) {
                break;
            }
            $checkIn = CheckIn::firstOrCreate(
                ['assignment_id' => $a->id, 'due_at' => $this->dueInstant($dueLocal, $tz)],
                ['gym_id' => $a->gym_id, 'form_id' => $a->form_id, 'player_id' => $a->player_id, 'status' => 'pending']
            );
            $created += $checkIn->wasRecentlyCreated ? 1 : 0;
            $next = $this->advance($a->form, $dueLocal);
            $a->next_due_at = $next ? $this->dueInstant($next, $tz) : null;
            if (! $next) {
                $a->active = false;
            }
            $a->save();
        }

        return $created;
    }

    // ------------------------------------------------------------------ submission

    /**
     * @param  array<int|string, mixed>  $answers  question_id => value (UploadedFile for photo questions)
     */
    public function submit(CheckIn $checkIn, array $answers, User $actor): CheckIn
    {
        if (! $checkIn->isOpen()) {
            throw ValidationException::withMessages(['check_in' => [__('progress.checkin_not_open')]]);
        }
        $checkIn->loadMissing(['form.questions', 'player']);
        $questions = $checkIn->form->questions;
        $clean = $this->validateAnswers($questions, $answers);

        $stored = [];
        $checkIn = DB::transaction(function () use ($checkIn, $questions, $clean, $actor, &$stored) {
            $checkIn->answers()->delete();
            foreach ($questions as $q) {
                if (! array_key_exists($q->id, $clean)) {
                    continue;
                }
                $value = $clean[$q->id];
                $mediaId = null;
                if ($value instanceof UploadedFile) {
                    $media = $this->media->store($value, 'check-in-photos', null, true, $checkIn->gym_id);
                    $stored[] = $media;
                    $mediaId = $media->id;
                    $value = null;
                }
                $answer = $checkIn->answers()->create(['question_id' => $q->id, 'value' => $value, 'media_id' => $mediaId]);
                if ($mediaId) {
                    $media->forceFill(['model_type' => $answer->getMorphClass(), 'model_id' => $answer->id])->save();
                }
            }
            $checkIn->forceFill(['status' => 'submitted', 'submitted_at' => now()])->save();
            $this->syncMetrics($checkIn, $questions, $clean, $actor);

            return $checkIn;
        });

        DB::afterCommit(fn () => event(new CheckInSubmitted($checkIn)));
        $checkIn->loadMissing('player.coach.user', 'player.user');
        if ($coachUser = $checkIn->player?->coach?->user) {
            $this->notifications->notify($coachUser, 'checkin.submitted', $this->vars($checkIn), ['check_in_id' => $checkIn->id]);
        }

        return $checkIn;
    }

    /** @return array<int, mixed> question_id => normalized value */
    public function validateAnswers(Collection $questions, array $answers): array
    {
        $errors = [];
        $clean = [];
        foreach ($questions as $q) {
            /** @var CheckInQuestion $q */
            $key = "answers.{$q->id}";
            $raw = $answers[$q->id] ?? $answers[(string) $q->id] ?? null;
            $empty = $raw === null || $raw === '' || $raw === [];
            if ($empty) {
                if ($q->is_required) {
                    $errors[$key] = [__('progress.answer_required')];
                }
                continue;
            }
            try {
                $clean[$q->id] = $this->normalize($q, $raw);
            } catch (\InvalidArgumentException $e) {
                $errors[$key] = [$e->getMessage()];
            }
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        return $clean;
    }

    private function normalize(CheckInQuestion $q, mixed $raw): mixed
    {
        $invalid = fn () => new \InvalidArgumentException(__('progress.answer_invalid'));
        $range = function (float $v, ?float $min, ?float $max) {
            if (($min !== null && $v < $min) || ($max !== null && $v > $max)) {
                throw new \InvalidArgumentException(__('progress.answer_out_of_range', ['min' => $min ?? '-∞', 'max' => $max ?? '∞']));
            }
        };

        switch ($q->type) {
            case 'text':
            case 'textarea':
                if (! is_scalar($raw) || $raw instanceof UploadedFile) {
                    throw $invalid();
                }
                $s = trim((string) $raw);
                if (mb_strlen($s) > ($q->type === 'text' ? 1000 : 10000)) {
                    throw $invalid();
                }

                return $s;
            case 'number':
                if (! is_numeric($raw)) {
                    throw $invalid();
                }
                $range((float) $raw, $q->min, $q->max);

                return (float) $raw;
            case 'rating':
            case 'scale':
                if (! is_numeric($raw) || (float) $raw != (int) $raw) {
                    throw $invalid();
                }
                [$min, $max] = $q->type === 'rating' ? [$q->min ?? 1, $q->max ?? 5] : [$q->min ?? 1, $q->max ?? 10];
                $range((float) $raw, $min, $max);

                return (int) $raw;
            case 'yes_no':
                $b = filter_var($raw, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                if ($b === null) {
                    throw $invalid();
                }

                return $b;
            case 'select':
                if (! is_scalar($raw) || ! in_array((string) $raw, $q->optionValues(), true)) {
                    throw $invalid();
                }

                return (string) $raw;
            case 'multiselect':
                $values = is_array($raw) ? array_map('strval', $raw) : null;
                if (! $values || array_diff($values, $q->optionValues())) {
                    throw $invalid();
                }
                if (($q->min !== null && count($values) < $q->min) || ($q->max !== null && count($values) > $q->max)) {
                    throw $invalid();
                }

                return array_values(array_unique($values));
            case 'date':
                if (! is_string($raw) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $raw) || ! strtotime($raw)) {
                    throw $invalid();
                }

                return $raw;
            case 'photo':
                if (! $raw instanceof UploadedFile || ! $raw->isValid()
                    || ! in_array($raw->getMimeType(), MediaService::MIMES['image'], true)
                    || $raw->getSize() > MediaService::MAX_KB['image'] * 1024) {
                    throw $invalid();
                }

                return $raw;
        }

        throw $invalid();
    }

    /** Map answers with a metric_key onto recovery logs (1-5 scales) and body weight. Never blocks the submission. */
    private function syncMetrics(CheckIn $checkIn, Collection $questions, array $clean, User $actor): void
    {
        try {
            $recovery = [];
            foreach ($questions as $q) {
                if (! $q->metric_key || ! array_key_exists($q->id, $clean) || ! is_numeric($clean[$q->id])) {
                    continue;
                }
                $v = (float) $clean[$q->id];
                if ($q->metric_key === 'weight') {
                    $type = MeasurementType::where('slug', MeasurementType::BODY_WEIGHT)->first();
                    if ($type) {
                        $this->measurements->record($checkIn->player, ['measurement_type_id' => $type->id, 'value' => $v, 'note' => null], $actor);
                    }
                    continue;
                }
                if ($q->metric_key === 'sleep_hours') {
                    $recovery['sleep_hours'] = min(24, max(0, $v));
                    continue;
                }
                $min = $q->min ?? 1;
                $max = $q->max ?? ($q->type === 'rating' ? 5 : 10);
                $five = $max > $min ? (int) round(1 + ($v - $min) / ($max - $min) * 4) : 3;
                $five = max(1, min(5, $five));
                match ($q->metric_key) {
                    'sleep' => $recovery['sleep_quality'] = $five,
                    'energy' => $recovery['fatigue'] = 6 - $five,
                    'fatigue' => $recovery['fatigue'] = $five,
                    'stress' => $recovery['stress'] = $five,
                    'soreness' => $recovery['soreness'] = $five,
                    'mood' => $recovery['mood'] = $five,
                    default => null,
                };
            }
            if ($recovery) {
                RecoveryLog::updateOrCreate(
                    ['player_id' => $checkIn->player_id, 'log_date' => GymClock::today()->toDateString()],
                    $recovery + ['gym_id' => $checkIn->gym_id]
                );
            }
        } catch (\Throwable $e) {
            Log::warning('Check-in metric sync failed', ['check_in_id' => $checkIn->id, 'error' => $e->getMessage()]);
        }
    }

    public function review(CheckIn $checkIn, ?string $feedback, User $reviewer): CheckIn
    {
        if (! in_array($checkIn->status, ['submitted', 'reviewed'], true)) {
            throw ValidationException::withMessages(['status' => [__('progress.checkin_not_submitted')]]);
        }
        $checkIn->forceFill([
            'status' => 'reviewed', 'coach_feedback' => $feedback, 'reviewed_by' => $reviewer->id, 'reviewed_at' => now(),
        ])->save();
        $checkIn->loadMissing(['player.user', 'form']);
        if ($user = $checkIn->player?->user) {
            $this->notifications->notify($user, 'checkin.reviewed', $this->vars($checkIn) + ['coach_name' => $reviewer->name], ['check_in_id' => $checkIn->id]);
        }

        return $checkIn;
    }

    /** @return array{current:int, best:int} consecutive submitted check-ins (most recent first). */
    public function streak(Player $player): array
    {
        $statuses = CheckIn::where('player_id', $player->id)
            ->where(fn ($q) => $q->where('due_at', '<=', now())->orWhereIn('status', ['submitted', 'reviewed']))
            ->orderByDesc('due_at')->limit(500)->pluck('status');
        $current = 0;
        $best = 0;
        $run = 0;
        $counting = true;
        foreach ($statuses as $s) {
            if (in_array($s, ['submitted', 'reviewed'], true)) {
                $run++;
                $current = $counting ? $run : $current;
            } elseif ($s === 'pending' && $counting && $run === 0) {
                continue; // due today, still open
            } else {
                $counting = false;
                $best = max($best, $run);
                $run = 0;
            }
        }

        return ['current' => $current, 'best' => max($best, $run)];
    }

    public function vars(CheckIn $c): array
    {
        $c->loadMissing(['player.user', 'form']);

        return [
            'player_name' => $c->player?->user?->name,
            'form_name' => $c->form?->name,
            'due_date' => $c->due_at?->toDateString(),
            'check_in_id' => $c->id,
        ];
    }
}
