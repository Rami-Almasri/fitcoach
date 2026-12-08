<?php

namespace App\Http\Requests\Admin\Player;

use App\Models\Coach;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;

class AssignCoachRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // PlayerPolicy::assignCoach in controller
    }

    public function rules(): array
    {
        return [
            'coach_id' => ['present', 'nullable', 'integer', BelongsToTenant::for(Coach::class)],
            'force' => ['sometimes', 'boolean'],
        ];
    }
}
