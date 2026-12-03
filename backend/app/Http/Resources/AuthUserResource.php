<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The authenticated user's session payload: identity, tenant + branding, permissions,
 * enabled features and portals. The SPA derives all UX gating from this (never from role names).
 */
class AuthUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->resource;
        $gym = $user->gym;
        $gymId = tenant()->id() ?? $gym?->id;

        $permissions = $user->is_super_admin
            ? \App\Models\Permission::pluck('name')->all()
            : $user->getAllPermissions()->pluck('name')->values()->all();

        $settings = settings();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'email' => $user->email,
            'phone' => $user->phone,
            'avatar_url' => $user->avatar_url,
            'locale' => $user->locale ?? $gym?->locale ?? config('app.locale'),
            'timezone' => $user->timezone ?? $gym?->timezone ?? 'UTC',
            'theme_preference' => $user->theme_preference ?? 'system',
            'email_verified' => $user->email_verified_at !== null,
            'is_super_admin' => (bool) $user->is_super_admin,
            'gym' => $gym ? array_merge((new GymPublicResource($gym))->resolve($request), [
                'units' => [
                    'weight' => $settings->get('units.weight', null, $gymId),
                    'height' => $settings->get('units.height', null, $gymId),
                    'distance' => $settings->get('units.distance', null, $gymId),
                    'water' => $settings->get('units.water', null, $gymId),
                ],
            ]) : null,
            'roles' => $user->getRoleNames()->values()->all(),
            'permissions' => $permissions,
            'features' => features()->all($gymId),
            'portals' => $user->portals(),
            'coach_id' => $user->coach?->id,
            'player_id' => $user->player?->id,
            'last_login_at' => $user->last_login_at?->toIso8601String(),
        ];
    }
}
