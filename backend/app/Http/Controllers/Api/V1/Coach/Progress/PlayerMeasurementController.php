<?php

namespace App\Http\Controllers\Api\V1\Coach\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Shared\Progress\MeasurementEndpoints;
use App\Http\Requests\Progress\MeasurementRequest;
use App\Models\Player;
use App\Models\PlayerMeasurement;
use App\Services\Progress\PlayerAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlayerMeasurementController extends ApiController
{
    use MeasurementEndpoints;

    public function index(Request $request, Player $player): JsonResponse
    {
        return $this->listFor($request, PlayerAccess::ensure($request->user(), $player));
    }

    public function store(MeasurementRequest $request, Player $player): JsonResponse
    {
        return $this->storeFor($request, PlayerAccess::ensure($request->user(), $player));
    }

    public function update(MeasurementRequest $request, Player $player, PlayerMeasurement $measurement): JsonResponse
    {
        return $this->updateFor($request, PlayerAccess::ensure($request->user(), $player), $measurement);
    }

    public function destroy(Request $request, Player $player, PlayerMeasurement $measurement): JsonResponse
    {
        return $this->destroyFor(PlayerAccess::ensure($request->user(), $player), $measurement);
    }

    public function summary(Request $request, Player $player): JsonResponse
    {
        return $this->summaryFor(PlayerAccess::ensure($request->user(), $player));
    }

    public function series(Request $request, Player $player): JsonResponse
    {
        return $this->seriesFor($request, PlayerAccess::ensure($request->user(), $player));
    }
}
