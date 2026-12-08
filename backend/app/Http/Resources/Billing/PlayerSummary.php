<?php

namespace App\Http\Resources\Billing;

use App\Models\Player;

/** Compact player representation used by billing/gamification resources (requires player.user eager loaded). */
final class PlayerSummary
{
    public static function make(?Player $player): ?array
    {
        if (! $player) {
            return null;
        }
        $user = $player->relationLoaded('user') ? $player->user : null;

        return [
            'id' => $player->id,
            'name' => $user?->name,
            'email' => $user?->email,
            'avatar_url' => $user?->avatar_url,
        ];
    }

    /** Privacy-preserving display name: first name + last initial. */
    public static function displayName(?string $first, ?string $last): string
    {
        $first = trim((string) $first);
        $initial = mb_substr(trim((string) $last), 0, 1);

        return trim($first.($initial !== '' ? ' '.mb_strtoupper($initial).'.' : '')) ?: '—';
    }
}
