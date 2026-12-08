<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Gym\GymMediaRequest;
use App\Http\Requests\Admin\Gym\UpdateMyGymRequest;
use App\Http\Resources\Admin\GymDetailResource;
use App\Services\Admin\GymService;
use Illuminate\Http\JsonResponse;

/** The current tenant's own gym (gym owners / managers). */
class MyGymController extends AdminController
{
    public function __construct(private GymService $gyms)
    {
    }

    public function show(): JsonResponse
    {
        return $this->success(new GymDetailResource($this->requireGym()));
    }

    public function update(UpdateMyGymRequest $request): JsonResponse
    {
        $gym = $this->requireGym();
        $this->gyms->update($gym, $request->validated());

        return $this->success(new GymDetailResource($gym->refresh()), __('api.updated'));
    }

    public function onboarding(): JsonResponse
    {
        return $this->success($this->gyms->onboarding($this->requireGym()));
    }

    public function uploadMedia(GymMediaRequest $request, string $type): JsonResponse
    {
        $gym = $this->requireGym();
        $this->gyms->storeMedia($gym, $type, $request->file('file'));

        return $this->success(new GymDetailResource($gym->refresh()), __('api.saved'));
    }

    public function deleteMedia(string $type): JsonResponse
    {
        $gym = $this->requireGym();
        $this->gyms->deleteMedia($gym, $type);

        return $this->success(new GymDetailResource($gym->refresh()), __('api.deleted'));
    }
}
