<?php

namespace App\Http\Controllers\Api\V1\Coach\Training\Concerns;

use App\Models\Player;
use App\Models\Program;
use App\Models\User;
use App\Models\Workout;
use App\Services\Training\TrainingAccess;

/**
 * Explicit, tenant-scoped resolution of route ids (404 when outside the gym, 403 when not accessible).
 * Route params are plain ids: the tenant is set by middleware after implicit binding would have run.
 */
trait ResolvesTrainingModels
{
    protected function access(): TrainingAccess
    {
        return app(TrainingAccess::class);
    }

    protected function coachPlayer(User $user, int $id): Player
    {
        $player = Player::with('user')->findOrFail($id);
        abort_unless($this->access()->canAccessPlayer($user, $player), 403);

        return $player;
    }

    protected function viewableWorkout(User $user, int $id, bool $withTrashed = false): Workout
    {
        $workout = Workout::query()->when($withTrashed, fn ($q) => $q->withTrashed())->findOrFail($id);
        abort_unless($this->access()->canViewWorkout($user, $workout), 403);

        return $workout;
    }

    protected function manageableWorkout(User $user, int $id, bool $withTrashed = false): Workout
    {
        $workout = Workout::query()->when($withTrashed, fn ($q) => $q->withTrashed())->findOrFail($id);
        abort_unless($this->access()->canManageWorkout($user, $workout), 403);

        return $workout;
    }

    protected function viewableProgram(User $user, int $id, bool $withTrashed = false): Program
    {
        $program = Program::query()->when($withTrashed, fn ($q) => $q->withTrashed())->findOrFail($id);
        abort_unless($this->access()->canViewProgram($user, $program), 403);

        return $program;
    }

    protected function manageableProgram(User $user, int $id, bool $withTrashed = false): Program
    {
        $program = Program::query()->when($withTrashed, fn ($q) => $q->withTrashed())->findOrFail($id);
        abort_unless($this->access()->canManageProgram($user, $program), 403);

        return $program;
    }
}
