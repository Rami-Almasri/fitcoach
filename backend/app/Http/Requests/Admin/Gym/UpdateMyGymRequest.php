<?php

namespace App\Http\Requests\Admin\Gym;

use App\Http\Requests\Admin\Concerns\GymRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Gym owner/manager updating their own gym. Slug, status and trial are platform-managed
 * (not accepted here); branding requires `branding.manage`.
 */
class UpdateMyGymRequest extends FormRequest
{
    use GymRules;

    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user->can('gyms.update')) {
            return false;
        }

        return ! $this->has('branding') || $user->can('branding.manage');
    }

    public function rules(): array
    {
        return $this->gymProfileRules(false, tenant()->gym(), platform: false);
    }

    public function withValidator($validator): void
    {
        $validator->after(fn ($v) => $this->validateBusinessHours($v));
    }
}
