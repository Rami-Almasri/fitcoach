<?php

namespace App\Listeners\Gamification;

use App\Events\CheckInSubmitted;
use App\Events\HabitLogged;
use App\Events\PersonalRecordCreated;
use App\Events\WorkoutCompleted;
use App\Models\Player;
use App\Services\Gamification\PointsService;
use Illuminate\Support\Facades\Log;

/**
 * Awards points for domain events of other modules. Defensive by design: only reads ids
 * (player_id / gym_id / record id) from the event models and never breaks the emitting request.
 * Badge evaluation + challenge progress are queued afterwards (RefreshPlayerGamification).
 */
class AwardActivityPoints
{
    public function __construct(private PointsService $points)
    {
    }

    public function handleWorkoutCompleted(WorkoutCompleted $event): void
    {
        $this->award($event->workoutLog ?? null, 'workout.completed', 'workout_log');
    }

    public function handlePersonalRecordCreated(PersonalRecordCreated $event): void
    {
        $this->award($event->record ?? null, 'pr.created', 'personal_record');
    }

    public function handleCheckInSubmitted(CheckInSubmitted $event): void
    {
        $this->award($event->checkIn ?? null, 'checkin.submitted', 'check_in');
    }

    public function handleHabitLogged(HabitLogged $event): void
    {
        $model = $event->habitLog ?? null;
        // Only completed habit logs earn points when the module exposes a completion flag.
        if ($model && array_key_exists('completed', $model->getAttributes()) && ! $model->getAttribute('completed')) {
            return;
        }
        $this->award($model, 'habit.logged', 'habit_log');
    }

    private function award(?object $model, string $eventKey, string $sourceType): void
    {
        try {
            $playerId = $model?->player_id ?? null;
            $sourceId = $model?->getKey() ?? null;
            if (! $playerId || ! $sourceId) {
                return;
            }
            $player = Player::withoutGymScope()->find($playerId);
            if (! $player) {
                return;
            }
            tenant()->runAs((int) $player->gym_id, fn () => $this->points->award($player, $eventKey, $sourceType, (int) $sourceId));
        } catch (\Throwable $e) {
            Log::warning('Gamification points award failed', ['event' => $eventKey, 'error' => $e->getMessage()]);
        }
    }
}
