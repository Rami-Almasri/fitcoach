<?php

namespace App\Policies;

use App\Models\CoachNote;
use App\Models\User;

/** Notes are edited/deleted by their author, or by staff who oversee all players. */
class CoachNotePolicy
{
    public function update(User $user, CoachNote $note): bool
    {
        return $user->can('notes.manage')
            && ($note->author_id === $user->id || $user->can('players.view_all'));
    }

    public function delete(User $user, CoachNote $note): bool
    {
        return $this->update($user, $note);
    }
}
