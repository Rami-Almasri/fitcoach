<?php

namespace App\Services\Progress;

use App\Models\Coach;
use App\Models\Player;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Validation\ValidationException;

/**
 * Relationship checks shared by the progress module:
 *  - player portal → the authenticated user's own player record
 *  - coach portal  → assigned players (Player::isAccessibleBy), admins with players.view_all see all
 * Inaccessible / cross-tenant records always surface as 404.
 */
class PlayerAccess
{
    /** Own player profile of the authenticated user (player portal). */
    public static function self(User $user): Player
    {
        $player = self::loadRelation($user, 'player', Player::class);
        abort_if(! $player || $player->gym_id !== tenant()->id() && ! tenant()->isBypassed(), 404);

        return $player;
    }

    /** Ensure a staff user may access the given player (coach portal). */
    public static function ensure(User $user, Player $player): Player
    {
        self::loadRelation($user, 'coach', Coach::class);
        abort_unless($player->isAccessibleBy($user), 404);

        return $player;
    }

    public static function canAccess(User $user, Player $player): bool
    {
        self::loadRelation($user, 'coach', Coach::class);

        return $player->isAccessibleBy($user);
    }

    /**
     * Players the user coaches (coach portal lists). Admins with players.view_all get every player of the gym.
     */
    public static function coachedQuery(User $user): Builder
    {
        self::loadRelation($user, 'coach', Coach::class);
        if ($user->is_super_admin || $user->can('players.view_all')) {
            return Player::query();
        }
        $coachId = $user->coach?->id;

        return Player::query()->where('coach_id', $coachId ?? 0);
    }

    /** Validate & return players for bulk actions (assign forms/habits). */
    public static function ensureMany(User $user, array $ids, string $field = 'player_ids')
    {
        $players = self::coachedQuery($user)->whereKey($ids)->get();
        if ($players->count() !== count(array_unique($ids))) {
            throw ValidationException::withMessages([$field => [__('progress.player_not_accessible')]]);
        }

        return $players;
    }

    /** (Re)loads a hasOne profile inside the current tenant (relations loaded before the tenant was set may be stale/null). */
    public static function loadRelation(User $user, string $relation, string $class): mixed
    {
        if (! $user->relationLoaded($relation) || $user->getRelation($relation) === null) {
            $user->setRelation($relation, $class::query()->where('user_id', $user->id)->first());
        }

        return $user->getRelation($relation);
    }
}
