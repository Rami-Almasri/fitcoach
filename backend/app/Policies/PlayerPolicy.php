<?php

namespace App\Policies;

use App\Models\Player;
use App\Models\User;

/**
 * Permission + relationship checks for player records (admin & coach portals).
 * A coach reaches only assigned players unless they hold `players.view_all`.
 * Tenant isolation is enforced earlier by the gym global scope (other gyms → 404).
 */
class PlayerPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('players.view') || $user->can('players.view_all');
    }

    public function view(User $user, Player $player): bool
    {
        return $this->viewAny($user) && $this->reaches($user, $player);
    }

    public function create(User $user): bool
    {
        return $user->can('players.create');
    }

    public function update(User $user, Player $player): bool
    {
        return $user->can('players.update') && $this->reaches($user, $player);
    }

    public function delete(User $user, Player $player): bool
    {
        return $user->can('players.delete') && $this->reaches($user, $player);
    }

    public function restore(User $user, Player $player): bool
    {
        return $this->delete($user, $player);
    }

    public function assignCoach(User $user, Player $player): bool
    {
        return $user->can('players.assign_coach') && $this->reaches($user, $player);
    }

    public function manageNotes(User $user, Player $player): bool
    {
        return $user->can('notes.manage') && $this->reaches($user, $player);
    }

    /** Staff relationship only: a player's own account never passes through admin/coach endpoints. */
    private function reaches(User $user, Player $player): bool
    {
        if ($user->is_super_admin || $user->can('players.view_all')) {
            return true;
        }
        $user->loadMissing('coach');

        return $user->coach !== null && $player->coach_id === $user->coach->id;
    }
}
