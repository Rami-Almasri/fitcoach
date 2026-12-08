<?php

namespace App\Http\Requests\Admin\Gym;

use App\Http\Requests\Admin\Concerns\GymRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class StoreGymRequest extends FormRequest
{
    use GymRules;

    public function authorize(): bool
    {
        return $this->user()->can('admin.platform');
    }

    public function rules(): array
    {
        return array_merge($this->gymProfileRules(true), [
            'owner' => ['sometimes', 'nullable', 'array:first_name,last_name,email,phone,password,send_invite'],
            'owner.first_name' => ['required_with:owner', 'string', 'max:100'],
            'owner.last_name' => ['nullable', 'string', 'max:100'],
            'owner.email' => ['required_with:owner', 'email', 'max:191', 'unique:users,email'],
            'owner.phone' => ['nullable', 'string', 'max:40'],
            'owner.password' => ['nullable', 'string', Password::min(8)],
            'owner.send_invite' => ['sometimes', 'boolean'],
        ]);
    }

    public function withValidator($validator): void
    {
        $validator->after(fn ($v) => $this->validateBusinessHours($v));
    }
}
