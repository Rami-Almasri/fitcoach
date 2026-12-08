<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\UserRolesRequest;
use App\Http\Resources\Admin\UserResource;
use App\Models\Role;
use App\Models\User;
use App\Services\Admin\RoleService;
use App\Services\Admin\UserAccountService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/** All accounts of the gym (staff, coaches, players). Platform view lists every gym. */
class UserController extends AdminController
{
    public function index(Request $request): JsonResponse
    {
        $gymId = $this->gymId();
        $query = User::query()->with(['coach:id,user_id', 'player:id,user_id'])
            ->when($gymId, fn ($q) => $q->where('users.gym_id', $gymId));

        $rolesTable = config('permission.table_names.model_has_roles');
        $list = ListQuery::for($query, $request)
            ->search(['name', 'first_name', 'last_name', 'email', 'phone'])
            ->filters([
                'status' => 'in',
                'gym_id' => fn ($q, $v) => $gymId ? null : $q->where('users.gym_id', $v),
                'role' => function ($q, $value) use ($rolesTable) {
                    $roles = is_array($value) ? $value : explode(',', (string) $value);
                    $q->whereExists(fn ($s) => $s->from($rolesTable)->join('roles', 'roles.id', '=', "{$rolesTable}.role_id")
                        ->whereColumn("{$rolesTable}.model_id", 'users.id')
                        ->where("{$rolesTable}.model_type", 'user')
                        ->where(fn ($w) => $w->whereIn('roles.id', array_filter($roles, 'is_numeric'))->orWhereIn('roles.name', $roles)));
                },
                'type' => function ($q, $value) {
                    match ($value) {
                        'coach' => $q->whereHas('coach'),
                        'player' => $q->whereHas('player'),
                        'staff' => $q->whereDoesntHave('player'),
                        default => null,
                    };
                },
                'created_at' => 'date_range',
                'last_login_at' => 'date_range',
            ])
            ->sorts(['name', 'email', 'created_at', 'last_login_at', 'status'], default: 'name')
            ->withTrashed($request->boolean('trashed'));

        $page = $list->paginate();
        $this->attachRoles($page->getCollection());

        return $this->paginated($page, UserResource::class);
    }

    public function show(User $user): JsonResponse
    {
        $user = $this->findInScope($user->id);
        $this->attachRoles(collect([$user]));

        return $this->success(new UserResource($user));
    }

    public function updateRoles(UserRolesRequest $request, User $user, RoleService $roles): JsonResponse
    {
        $user = $this->findInScope($user->id);
        abort_if($user->id === $request->user()->id, 422, __('admin.cannot_modify_self'));
        abort_if($user->is_super_admin && ! $request->user()->is_super_admin, 403);

        $models = Role::with('permissions')->whereKey($request->validated('roles'))->where('gym_id', $user->gym_id)->get();
        tenant()->runAs($user->gym_id, fn () => $roles->syncUserRoles($user->unsetRelation('roles'), $models, $request->user()));
        $this->attachRoles(collect([$user]));

        return $this->success(new UserResource($user), __('api.updated'));
    }

    public function suspend(Request $request, User $user, UserAccountService $accounts): JsonResponse
    {
        $user = $this->findInScope($user->id);
        abort_if($user->id === $request->user()->id, 422, __('admin.cannot_modify_self'));
        abort_if($user->is_super_admin, 403);
        $accounts->suspend($user);
        $this->attachRoles(collect([$user]));

        return $this->success(new UserResource($user), __('api.updated'));
    }

    public function activate(Request $request, User $user, UserAccountService $accounts): JsonResponse
    {
        $user = $this->findInScope($user->id);
        $accounts->activate($user);
        $this->attachRoles(collect([$user]));

        return $this->success(new UserResource($user), __('api.updated'));
    }

    /** Users are not globally scoped: enforce the tenant boundary explicitly (404 outside). */
    private function findInScope(int $id): User
    {
        return User::query()->with(['coach:id,user_id', 'player:id,user_id'])
            ->when($this->gymId(), fn ($q, $gymId) => $q->where('gym_id', $gymId))
            ->findOrFail($id);
    }

    /** Roles per user without relying on the current spatie team (works in platform view). */
    private function attachRoles(Collection $users): void
    {
        if ($users->isEmpty()) {
            return;
        }
        $table = config('permission.table_names.model_has_roles');
        $rows = DB::table($table)->join('roles', 'roles.id', '=', "{$table}.role_id")
            ->where("{$table}.model_type", 'user')
            ->whereIn("{$table}.model_id", $users->pluck('id'))
            ->orderBy('roles.sort_order')
            ->get(["{$table}.model_id", 'roles.id', 'roles.name', 'roles.gym_id'])
            ->groupBy('model_id');

        foreach ($users as $user) {
            $user->setAttribute('role_list', ($rows[$user->id] ?? collect())
                ->filter(fn ($r) => $r->gym_id === null || $r->gym_id === $user->gym_id)
                ->map(fn ($r) => ['id' => $r->id, 'name' => $r->name])->values()->all());
        }
    }
}
