<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Services\Progress\PlayerAccess;
use App\Services\Progress\StreakService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StreakController extends ApiController
{
    public function __invoke(Request $request, StreakService $streaks): JsonResponse
    {
        return $this->success($streaks->forPlayer(PlayerAccess::self($request->user()), $request->user()));
    }
}
