<?php

namespace App\Services\Admin;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\PermissionRegistrar;

/**
 * Role management with privilege-escalation protection:
 *  - a non-super-admin can only grant permissions they hold themselves;
 *  - platform-only permissions can never be granted by gym admins;
 *  - locked roles cannot be renamed or deleted;
 *  - deleting a role in use requires a replacement role.
 * Every change is audited.
 */
class RoleService
{
    /** Permissions that only make sense for platform operators. */
    public const PLATFORM_ONLY = ['gyms.create', 'gyms.delete', 'gyms.manage_status', 'features.manage', 'system.health'];

    public const GUARD = 'web';

    /** Permission names the actor may grant (null = unrestricted, i.e. super admin). */
    public function grantableBy(User $actor): ?Collection
    {
        if ($actor->is_super_admin) {
            return null;
        }

        return $actor->getAllPermissions()->pluck('name')
            ->reject(fn ($p) => in_array($p, self::PLATFORM_ONLY, true))
            ->values();
    }

    /**
     * Ensure the actor may grant every NEW permission (those not already on the role).
     *
     * @param  iterable<string>  $permissions
     * @param  iterable<string>  $existing
     */
    public function assertCanGrant(User $actor, iterable $permissions, iterable $existing = []): void
    {
        if ($actor->is_super_admin) {
            return;
        }
        $new = collect($permissions)->diff(collect($existing))->values();
        if ($new->isEmpty()) {
            return;
        }

        $platform = $new->intersect(self::PLATFORM_ONLY)->values();
        if ($platform->isNotEmpty()) {
            $this->deny(__('admin.permission_platform_only', ['permissions' => $platform->implode(', ')]), $platform->all());
        }

        $missing = $new->diff($this->grantableBy($actor))->values();
        if ($missing->isNotEmpty()) {
            $this->deny(__('admin.permission_not_grantable', ['permissions' => $missing->implode(', ')]), $missing->all());
        }
    }

    /** A user may only assign a role whose permissions they could grant themselves. */
    public function assertCanAssignRole(User $actor, Role $role): void
    {
        $this->assertCanGrant($actor, $this->permissionNames($role));
    }

    public function permissionNames(Role $role): Collection
    {
        return $role->relationLoaded('permissions')
            ? $role->permissions->pluck('name')
            : $role->permissions()->pluck('name');
    }

    public function create(?int $gymId, array $data, User $actor): Role
    {
        $permissions = array_values(array_unique($data['permissions'] ?? []));
        $this->assertCanGrant($actor, $permissions);

        return DB::transaction(function () use ($gymId, $data, $permissions) {
            $role = Role::create([
                'name' => $data['name'],
                'guard_name' => self::GUARD,
                'gym_id' => $gymId,
                'description' => $data['description'] ?? null,
                'is_locked' => false,
                'sort_order' => $data['sort_order'] ?? ((int) Role::where('gym_id', $gymId)->max('sort_order') + 1),
            ]);
            $role->syncPermissions($permissions);
            $this->flush();
            audit('role.created', $role, ['permissions' => $permissions], [], ['name' => $role->name, 'description' => $role->description]);

            return $role->load('permissions');
        });
    }

    public function update(Role $role, array $data, User $actor): Role
    {
        if ($role->is_locked && array_key_exists('name', $data) && $data['name'] !== $role->name) {
            throw ValidationException::withMessages(['name' => [__('admin.role_locked')]]);
        }

        $existing = $this->permissionNames($role)->all();
        $permissions = array_key_exists('permissions', $data) ? array_values(array_unique($data['permissions'] ?? [])) : null;
        if ($permissions !== null) {
            $this->assertCanGrant($actor, $permissions, $existing);
        }

        return DB::transaction(function () use ($role, $data, $permissions, $existing) {
            $old = $role->only(['name', 'description', 'sort_order']);
            $role->fill(array_intersect_key($data, array_flip(['name', 'description', 'sort_order'])))->save();
            $changes = array_intersect_key($role->getChanges(), $old);

            $meta = [];
            if ($permissions !== null) {
                $role->syncPermissions($permissions);
                $added = array_values(array_diff($permissions, $existing));
                $removed = array_values(array_diff($existing, $permissions));
                if ($added || $removed) {
                    $meta = ['permissions_added' => $added, 'permissions_removed' => $removed];
                }
            }
            $this->flush();
            if ($changes || $meta) {
                audit('role.updated', $role, $meta, array_intersect_key($old, $changes), $changes);
            }

            return $role->load('permissions');
        });
    }

    public function duplicate(Role $role, string $name, User $actor, ?int $gymId): Role
    {
        $permissions = $this->permissionNames($role)->all();
        $this->assertCanGrant($actor, $permissions);

        return DB::transaction(function () use ($role, $name, $permissions, $gymId) {
            $copy = Role::create([
                'name' => $name,
                'guard_name' => self::GUARD,
                'gym_id' => $gymId,
                'description' => $role->description,
                'is_locked' => false,
                'sort_order' => (int) Role::where('gym_id', $gymId)->max('sort_order') + 1,
            ]);
            $copy->syncPermissions($permissions);
            $this->flush();
            audit('role.duplicated', $copy, ['source_role_id' => $role->id, 'permissions' => $permissions]);

            return $copy->load('permissions');
        });
    }

    public function delete(Role $role, ?Role $reassignTo = null): void
    {
        if ($role->is_locked) {
            throw ValidationException::withMessages(['role' => [__('admin.role_locked')]]);
        }
        $userIds = $this->userIds($role);
        if ($userIds->isNotEmpty() && ! $reassignTo) {
            throw ValidationException::withMessages(['reassign_to' => [__('admin.role_has_users')]]);
        }

        DB::transaction(function () use ($role, $reassignTo, $userIds) {
            $table = config('permission.table_names.model_has_roles');
            $teamKey = config('permission.column_names.team_foreign_key');
            if ($reassignTo && $userIds->isNotEmpty()) {
                $already = DB::table($table)->where('role_id', $reassignTo->id)->where('model_type', (new User)->getMorphClass())
                    ->whereIn('model_id', $userIds)->pluck('model_id');
                $rows = $userIds->diff($already)->map(fn ($id) => [
                    'role_id' => $reassignTo->id,
                    'model_type' => (new User)->getMorphClass(),
                    'model_id' => $id,
                    $teamKey => $role->gym_id,
                ])->values()->all();
                if ($rows) {
                    DB::table($table)->insert($rows);
                }
            }
            audit('role.deleted', $role, array_filter([
                'name' => $role->name,
                'reassigned_to' => $reassignTo?->id,
                'users_moved' => $userIds->count() ?: null,
            ]));
            $role->delete(); // detaches permissions + model_has_roles rows
            $this->flush();
        });
    }

    /** Replace a user's roles (within the current team) with escalation checks. */
    public function syncUserRoles(User $user, Collection $roles, User $actor): void
    {
        foreach ($roles as $role) {
            $this->assertCanAssignRole($actor, $role);
        }
        $before = $user->getRoleNames()->values()->all();
        DB::transaction(function () use ($user, $roles) {
            $user->syncRoles($roles->all());
        });
        $this->flush();
        audit('user.roles_updated', $user, [], ['roles' => $before], ['roles' => $roles->pluck('name')->values()->all()]);
    }

    public function userIds(Role $role): Collection
    {
        return DB::table(config('permission.table_names.model_has_roles'))
            ->where('role_id', $role->id)
            ->where('model_type', (new User)->getMorphClass())
            ->pluck('model_id');
    }

    /** @return array<int,int> role_id => users count */
    public function userCounts(Collection $roleIds): array
    {
        return DB::table(config('permission.table_names.model_has_roles'))
            ->whereIn('role_id', $roleIds)
            ->where('model_type', (new User)->getMorphClass())
            ->selectRaw('role_id, COUNT(*) as aggregate')
            ->groupBy('role_id')
            ->pluck('aggregate', 'role_id')
            ->map(fn ($v) => (int) $v)
            ->all();
    }

    /** Permissions grouped for the admin UI, flagged with grantability for the actor. */
    public function groupedPermissions(User $actor): array
    {
        $grantable = $this->grantableBy($actor);
        $configOrder = array_keys(config('fitcoach_permissions', []));

        return Permission::query()->where('guard_name', self::GUARD)->orderBy('id')->get()
            ->groupBy(fn (Permission $p) => $p->group ?: 'other')
            ->sortBy(fn ($items, $group) => ($i = array_search($group, $configOrder, true)) === false ? PHP_INT_MAX : $i)
            ->map(fn ($items, $group) => [
                'group' => $group,
                'permissions' => $items->map(fn (Permission $p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'description' => $p->description,
                    'platform_only' => in_array($p->name, self::PLATFORM_ONLY, true),
                    'grantable' => $grantable === null || $grantable->contains($p->name),
                ])->values()->all(),
            ])->values()->all();
    }

    public function flush(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    private function deny(string $message, array $permissions): never
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => $message,
            'errors' => ['permissions' => $permissions],
        ], 403));
    }
}
