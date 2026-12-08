<?php

namespace App\Http\Requests\Admin\Gym;

use App\Http\Requests\Admin\Concerns\GymRules;
use Illuminate\Foundation\Http\FormRequest;

/** Platform update of any gym (super admin). */
class UpdateGymRequest extends FormRequest
{
    use GymRules;

    public function authorize(): bool
    {
        return $this->user()->can('admin.platform');
    }

    public function rules(): array
    {
        return $this->gymProfileRules(false, $this->route('gym'));
    }

    public function withValidator($validator): void
    {
        $validator->after(fn ($v) => $this->validateBusinessHours($v));
    }
}
