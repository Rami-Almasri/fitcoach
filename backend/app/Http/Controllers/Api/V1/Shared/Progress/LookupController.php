<?php

namespace App\Http\Controllers\Api\V1\Shared\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Admin\Progress\AppointmentTypeController;
use App\Http\Resources\Progress\MeasurementTypeResource;
use App\Models\AppointmentType;
use App\Models\MeasurementType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Active library items for pickers in any portal (bounded lists). */
class LookupController extends ApiController
{
    public function measurementTypes(Request $request): JsonResponse
    {
        return $this->success(MeasurementTypeResource::collection(
            MeasurementType::active()->orderBy('sort_order')->orderBy('id')->limit(200)->get()
        )->resolve($request));
    }

    public function appointmentTypes(Request $request): JsonResponse
    {
        return $this->success(AppointmentType::active()->orderBy('sort_order')->orderBy('id')->limit(200)->get()
            ->map(fn ($t) => AppointmentTypeController::present($t, $request))->values());
    }
}
