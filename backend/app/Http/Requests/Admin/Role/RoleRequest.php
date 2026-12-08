<?php

namespace App\Http\Requests\Admin\Role;

use App\Models\Role;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Gym role or (for /role-templates) platform template. The gym id the name must be unique
 * in is resolved by the controller and passed through the `role_scope_gym_id` route default.
 */
class RoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('roles.manage');
    }

    public function rules(): array
    {
        /** @var Role|null $role */
        $role = $this->route('role');
        $gymId = $this->scopeGymId();
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, 'string', 'max:100',
                Rule::unique('roles', 'name')
                    ->where(fn ($q) => $gymId === null ? $q->whereNull('gym_id') : $q->where('gym_id', $gymId))
                    ->where('guard_name', 'web')
                    ->ignore($this->route('role') ? (int) $this->route('role') : null),
            ],
            'description' => ['sometimes', 'nullable', 'string', 'max:255'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', 'distinct', Rule::exists('permissions', 'name')->where('guard_name', 'web')],
        ];
    }

    /** Templates (route name admin.role-templates.*) live at gym_id NULL. */
    public function scopeGymId(): ?int
    {
        return str_contains((string) $this->route()?->getName(), 'role-templates') ? null : tenant()->id();
    }
}
