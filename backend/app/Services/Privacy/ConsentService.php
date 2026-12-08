<?php

namespace App\Services\Privacy;

use App\Models\Consent;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Consent ledger. Registration should call:
 *   app(ConsentService::class)->record($user, 'terms', null, $request);
 * (AuthController belongs to core — see docs/modules/privacy.md.)
 */
class ConsentService
{
    public function record(User $user, string $type, ?string $version = null, ?Request $request = null): Consent
    {
        $request ??= request();

        return Consent::create([
            'user_id' => $user->id,
            'gym_id' => $user->gym_id,
            'type' => $type,
            'version' => $version ?? $this->currentVersion($type),
            'accepted_at' => now(),
            'ip' => $request?->ip(),
            'user_agent' => $request ? Str::limit((string) $request->userAgent(), 500, '') : null,
        ]);
    }

    public function revoke(User $user, string $type): int
    {
        return Consent::where('user_id', $user->id)->where('type', $type)->whereNull('revoked_at')->update(['revoked_at' => now()]);
    }

    public function currentVersion(string $type): string
    {
        return (string) config("fitcoach_privacy.consent_versions.{$type}", '1.0');
    }

    /** Current state per type: {type: {granted, version, current_version, accepted_at, revoked_at}} */
    public function status(User $user): array
    {
        $latest = Consent::where('user_id', $user->id)->orderByDesc('accepted_at')->orderByDesc('id')->get()->unique('type')->keyBy('type');

        return collect(Consent::TYPES)->mapWithKeys(fn ($type) => [$type => [
            'granted' => isset($latest[$type]) && $latest[$type]->revoked_at === null,
            'version' => $latest[$type]->version ?? null,
            'current_version' => $this->currentVersion($type),
            'needs_reconsent' => isset($latest[$type]) && $latest[$type]->revoked_at === null && $latest[$type]->version !== $this->currentVersion($type),
            'accepted_at' => isset($latest[$type]) ? $latest[$type]->accepted_at?->toIso8601String() : null,
            'revoked_at' => isset($latest[$type]) ? $latest[$type]->revoked_at?->toIso8601String() : null,
        ]])->all();
    }
}
