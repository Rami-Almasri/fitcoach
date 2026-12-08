<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Shared\Progress\MeasurementEndpoints;
use App\Http\Requests\Progress\MeasurementRequest;
use App\Models\PlayerMeasurement;
use App\Services\Progress\PlayerAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MeasurementController extends ApiController
{
    use MeasurementEndpoints;

    public function index(Request $request): JsonResponse
    {
        return $this->listFor($request, PlayerAccess::self($request->user()));
    }

    public function store(MeasurementRequest $request): JsonResponse
    {
        return $this->storeFor($request, PlayerAccess::self($request->user()));
    }

    public function update(MeasurementRequest $request, PlayerMeasurement $measurement): JsonResponse
    {
        return $this->updateFor($request, PlayerAccess::self($request->user()), $measurement);
    }

    public function destroy(Request $request, PlayerMeasurement $measurement): JsonResponse
    {
        return $this->destroyFor(PlayerAccess::self($request->user()), $measurement);
    }

    public function summary(Request $request): JsonResponse
    {
        return $this->summaryFor(PlayerAccess::self($request->user()));
    }

    public function series(Request $request): JsonResponse
    {
        return $this->seriesFor($request, PlayerAccess::self($request->user()));
    }
}
