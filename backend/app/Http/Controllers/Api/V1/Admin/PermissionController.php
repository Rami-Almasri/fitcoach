<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Services\Admin\RoleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Permission catalogue grouped for the role editor (bounded list, not paginated). */
class PermissionController extends AdminController
{
    public function __invoke(Request $request, RoleService $roles): JsonResponse
    {
        return $this->success($roles->groupedPermissions($request->user()));
    }
}
