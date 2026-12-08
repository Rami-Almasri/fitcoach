<?php

namespace App\Http\Requests\Progress;

use App\Models\AppointmentType;
use App\Models\Coach;
use App\Models\Player;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;

/** Staff create/update. Times are ISO-8601 (with offset) and stored in UTC. */
class AppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');

        return [
            'coach_id' => ['nullable', 'integer', BelongsToTenant::for(Coach::class)],
            'player_id' => [$creating ? 'required' : 'sometimes', 'nullable', 'integer', BelongsToTenant::for(Player::class)],
            'appointment_type_id' => ['nullable', 'integer', BelongsToTenant::for(AppointmentType::class, fn ($q) => $q->where('is_active', true))],
            'starts_at' => [$creating ? 'required' : 'sometimes', 'date'],
            'ends_at' => ['nullable', 'date', 'after:starts_at'],
            'location' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'override_availability' => ['sometimes', 'boolean'],
        ];
    }
}
