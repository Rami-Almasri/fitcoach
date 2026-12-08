<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Role\DeleteRoleRequest;
use App\Http\Requests\Admin\Role\DuplicateRoleRequest;
use App\Http\Requests\Admin\Role\RoleRequest;
use App\Http\Resources\Admin\RoleResource;
use App\Models\Role;
use App\Services\Admin\RoleService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Roles of the current gym. RoleTemplateController reuses this with scope gym_id NULL
 * (platform templates copied into new gyms).
 */
class RoleController extends AdminController
{
    public function __construct(protected RoleService $roles)
    {
    }

    /** Gym id the roles live in (NULL for templates). */
    protected function scopeGymId(): ?int
    {
        return $this->requireGym()->id;
    }

    public function index(Request $request): JsonResponse
    {
        $gymId = $this->scopeGymId();
        $query = Role::query()->withCount('permissions')
            ->when($gymId === null, fn ($q) => $q->whereNull('gym_id'), fn ($q) => $q->where('gym_id', $gymId));

        $list = ListQuery::for($query, $request)
            ->search(['name', 'description'])
            ->filters(['is_locked' => 'bool'])
            ->sorts(['sort_order', 'name', 'created_at'], default: 'sort_order');

        $page = $list->paginate();
        $counts = $this->roles->userCounts($page->getCollection()->pluck('id'));
        $page->getCollection()->each(fn (Role $r) => $r->setAttribute('users_count', $counts[$r->id] ?? 0));

        return $this->paginated($page, RoleResource::class);
    }

    public function store(RoleRequest $request): JsonResponse
    {
        $role = $this->roles->create($this->scopeGymId(), $request->validated(), $request->user());

        return $this->created($this->resource($role));
    }

    public function show(int $role): JsonResponse
    {
        return $this->success($this->resource($this->find($role)));
    }

    public function update(RoleRequest $request, int $role): JsonResponse
    {
        $model = $this->roles->update($this->find($role), $request->validated(), $request->user());

        return $this->success($this->resource($model), __('api.updated'));
    }

    public function duplicate(DuplicateRoleRequest $request, int $role): JsonResponse
    {
        $source = $this->find($role);
        $name = $request->validated('name') ?: $this->copyName($source);
        $copy = $this->roles->duplicate($source, $name, $request->user(), $this->scopeGymId());

        return $this->created($this->resource($copy));
    }

    public function destroy(DeleteRoleRequest $request, int $role): JsonResponse
    {
        $model = $this->find($role);
        $reassign = null;
        if ($id = $request->validated('reassign_to')) {
            if ((int) $id === $model->id) {
                throw ValidationException::withMessages(['reassign_to' => [__('validation.different', ['attribute' => 'reassign_to', 'other' => 'role'])]]);
            }
            $reassign = $this->find((int) $id);
            $this->roles->assertCanAssignRole($request->user(), $reassign);
        }
        $this->roles->delete($model, $reassign);

        return $this->noContent();
    }

    protected function find(int $id): Role
    {
        $gymId = $this->scopeGymId();

        return Role::query()->with('permissions')
            ->when($gymId === null, fn ($q) => $q->whereNull('gym_id'), fn ($q) => $q->where('gym_id', $gymId))
            ->findOrFail($id);
    }

    protected function resource(Role $role): RoleResource
    {
        $role->setAttribute('users_count', $this->roles->userCounts(collect([$role->id]))[$role->id] ?? 0);

        return new RoleResource($role->loadMissing('permissions'));
    }

    private function copyName(Role $role): string
    {
        $gymId = $this->scopeGymId();
        $base = $role->name.' (copy)';
        $name = $base;
        $i = 2;
        while (Role::where('name', $name)->when($gymId === null, fn ($q) => $q->whereNull('gym_id'), fn ($q) => $q->where('gym_id', $gymId))->exists()) {
            $name = "{$base} {$i}";
            $i++;
        }

        return $name;
    }
}
