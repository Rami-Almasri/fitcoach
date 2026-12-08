<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Models\Gym;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Validation\ValidationException;

/** Base controller for the admin module: tenant helpers on top of ApiController. */
abstract class AdminController extends ApiController
{
    use AuthorizesRequests;

    /** Current gym id (null in platform mode). */
    protected function gymId(): ?int
    {
        return tenant()->id();
    }

    /**
     * Gym-scoped writes need a gym. Super admins in platform mode must select one (X-Gym-Id).
     *
     * @throws ValidationException
     */
    protected function requireGym(): Gym
    {
        $gym = tenant()->gym();
        if (! $gym) {
            throw ValidationException::withMessages(['gym' => [__('admin.gym_required')]]);
        }

        return $gym;
    }
}
