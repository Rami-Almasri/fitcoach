<?php

namespace App\Services\Training;

use App\Models\Player;
use App\Models\Program;
use App\Models\User;
use App\Models\Workout;
use Illuminate\Database\Eloquent\Builder;

/**
 * Ownership rules for training content (on top of route permissions):
 *  - Gym admins (portal.admin) see/manage all workouts & programs of their gym.
 *  - Coaches see all templates of their gym + their own content; they manage only their own content.
 *  - Program-owned workout copies follow the program; per-player copies follow player access.
 */
class TrainingAccess
{
    public function isAdmin(User $user): bool
    {
        return $user->is_super_admin || $user->can('portal.admin');
    }

    public function scopeVisibleWorkouts(Builder $query, User $user): Builder
    {
        if ($this->isAdmin($user)) {
            return $query;
        }

        return $query->where(fn ($q) => $q->where('workouts.is_template', true)->orWhere('workouts.created_by', $user->id));
    }

    public function scopeVisiblePrograms(Builder $query, User $user): Builder
    {
        if ($this->isAdmin($user)) {
            return $query;
        }

        return $query->where(fn ($q) => $q->where('programs.is_template', true)->orWhere('programs.created_by', $user->id));
    }

    public function canViewWorkout(User $user, Workout $workout): bool
    {
        if ($this->isAdmin($user)) {
            return true;
        }
        if ($workout->player_id) {
            $player = Player::find($workout->player_id);

            return $player !== null && $player->isAccessibleBy($user);
        }
        if ($workout->program_id) {
            $program = Program::withTrashed()->find($workout->program_id);

            return $program !== null && $this->canViewProgram($user, $program);
        }

        return $workout->is_template || $workout->created_by === $user->id;
    }

    public function canManageWorkout(User $user, Workout $workout): bool
    {
        if ($this->isAdmin($user)) {
            return true;
        }
        if ($workout->player_id) {
            $player = Player::find($workout->player_id);

            return $player !== null && $player->isAccessibleBy($user) && $player->user_id !== $user->id;
        }
        if ($workout->program_id) {
            $program = Program::withTrashed()->find($workout->program_id);

            return $program !== null && $this->canManageProgram($user, $program);
        }

        return $workout->created_by === $user->id;
    }

    public function canViewProgram(User $user, Program $program): bool
    {
        return $this->isAdmin($user) || $program->is_template || $program->created_by === $user->id;
    }

    public function canManageProgram(User $user, Program $program): bool
    {
        return $this->isAdmin($user) || $program->created_by === $user->id;
    }

    /** Coach/admin access to a player's training data (tenant scope gives 404, relationship gives 403). */
    public function canAccessPlayer(User $user, Player $player): bool
    {
        if ($player->user_id === $user->id) {
            return false; // coach endpoints are not for one's own player record
        }

        return $player->isAccessibleBy($user);
    }
}
