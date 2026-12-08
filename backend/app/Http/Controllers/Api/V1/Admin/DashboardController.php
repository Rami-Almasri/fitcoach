<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Services\Dashboard\AdminDashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin dashboard built from tagged widgets (`?widgets=totals,alerts` to fetch a subset). */
class DashboardController extends AdminController
{
    public function __invoke(Request $request, AdminDashboardService $dashboard): JsonResponse
    {
        $only = $request->filled('widgets')
            ? array_values(array_filter(explode(',', (string) $request->query('widgets'))))
            : null;

        return $this->success($dashboard->build($request->user(), $only));
    }
}
