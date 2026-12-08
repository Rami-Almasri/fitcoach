<?php

namespace App\Http\Requests\Admin\Gym;

use Illuminate\Foundation\Http\FormRequest;

class SuspendGymRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('admin.platform');
    }

    public function rules(): array
    {
        return ['reason' => ['required', 'string', 'max:255']];
    }
}
