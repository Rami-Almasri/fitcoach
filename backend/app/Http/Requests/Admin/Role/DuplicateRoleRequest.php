<?php

namespace App\Http\Requests\Admin\Role;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DuplicateRoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('roles.manage');
    }

    public function rules(): array
    {
        $gymId = str_contains((string) $this->route()?->getName(), 'role-templates') ? null : tenant()->id();

        return [
            'name' => ['sometimes', 'nullable', 'string', 'max:100',
                Rule::unique('roles', 'name')
                    ->where(fn ($q) => $gymId === null ? $q->whereNull('gym_id') : $q->where('gym_id', $gymId))
                    ->where('guard_name', 'web'),
            ],
        ];
    }
}
