<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UserRolesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('roles.manage') && $this->user()->can('users.update');
    }

    public function rules(): array
    {
        $gymId = tenant()->id() ?? $this->route('user')?->gym_id;

        return [
            'roles' => ['present', 'array', 'max:20'],
            'roles.*' => ['integer', 'distinct', Rule::exists('roles', 'id')->where('gym_id', $gymId)],
        ];
    }
}
