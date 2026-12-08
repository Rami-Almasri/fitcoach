<?php

namespace App\Services\Gyms;

use App\Models\Gym;
use App\Models\Role;
use App\Models\User;
use App\Support\Tenancy\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Spatie\Permission\PermissionRegistrar;

/**
 * Creates a fully usable tenant: gym row, per-gym copies of the role templates
 * (roles with gym_id NULL), and optionally an owner account.
 */
class GymProvisioningService
{
    public function __construct(private TenantContext $tenant)
    {
    }

    public function provision(array $attributes, ?array $owner = null): Gym
    {
        return DB::transaction(function () use ($attributes, $owner) {
            $attributes['slug'] ??= $this->uniqueSlug($attributes['name']);
            $gym = Gym::create($attributes);

            $this->cloneRoleTemplates($gym);
            \App\Services\Cms\LegalPageTemplates::ensureFor($gym);

            if ($owner) {
                $this->createOwner($gym, $owner);
            }

            audit('gym.provisioned', $gym);

            return $gym;
        });
    }

    /** Copy every template role (gym_id NULL) and its permissions into the gym. Idempotent. */
    public function cloneRoleTemplates(Gym $gym): void
    {
        $teamKey = config('permission.column_names.team_foreign_key');
        $templates = Role::with('permissions')->whereNull($teamKey)->get();

        foreach ($templates as $template) {
            $role = Role::firstOrCreate(
                ['name' => $template->name, 'guard_name' => $template->guard_name, $teamKey => $gym->id],
                ['description' => $template->description, 'is_locked' => $template->is_locked, 'sort_order' => $template->sort_order]
            );
            $role->syncPermissions($template->permissions);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function createOwner(Gym $gym, array $data): User
    {
        return $this->tenant->runAs($gym->id, function () use ($gym, $data) {
            $user = User::create([
                'gym_id' => $gym->id,
                'first_name' => $data['first_name'],
                'last_name' => $data['last_name'] ?? '',
                'email' => strtolower($data['email']),
                'phone' => $data['phone'] ?? null,
                'password' => $data['password'] ?? Str::password(16),
                'locale' => $gym->locale,
                'timezone' => $gym->timezone,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();
            $user->assignRole($this->roleFor($gym, 'general.owner_role'));

            return $user;
        });
    }

    /** Resolve the gym's role configured by a settings key (e.g. general.default_coach_role). */
    public function roleFor(Gym $gym, string $settingKey): Role
    {
        $name = settings()->get($settingKey, null, $gym->id);

        return Role::where('name', $name)
            ->where(config('permission.column_names.team_foreign_key'), $gym->id)
            ->firstOrFail();
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'gym';
        $slug = $base;
        $i = 2;
        while (Gym::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
