<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Services\Admin\SystemHealthService;
use Illuminate\Http\JsonResponse;

class SystemHealthController extends AdminController
{
    public function __invoke(SystemHealthService $health): JsonResponse
    {
        return $this->success($health->report());
    }
}
