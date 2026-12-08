<?php

namespace App\Http\Requests\Admin\Player;

use App\Models\Coach;
use App\Models\Player;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** {action: activate|suspend|assign_coach|delete, ids: [], coach_id?: int|null (null = unassign)} */
class BulkPlayerRequest extends FormRequest
{
    public const ACTIONS = [
        'activate' => 'players.update',
        'suspend' => 'players.update',
        'assign_coach' => 'players.assign_coach',
        'delete' => 'players.delete',
    ];

    public function authorize(): bool
    {
        $permission = self::ACTIONS[$this->input('action')] ?? null;

        return $permission === null || $this->user()->can($permission); // unknown action → 422
    }

    public function rules(): array
    {
        $user = $this->user()->loadMissing('coach');

        return [
            'action' => ['required', Rule::in(array_keys(self::ACTIONS))],
            // Every id must exist in the tenant AND be reachable by the actor.
            'ids' => ['required', 'array', 'min:1', 'max:500', BelongsToTenant::for(Player::class, fn ($q) => $q->accessibleBy($user))],
            'ids.*' => ['integer', 'distinct'],
            'coach_id' => ['nullable', 'integer', BelongsToTenant::for(Coach::class)],
        ];
    }
}
