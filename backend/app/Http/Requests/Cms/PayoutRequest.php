<?php

namespace App\Http\Requests\Cms;

use App\Models\Coach;
use App\Models\CoachPayout;
use App\Rules\BelongsToTenant;
use Illuminate\Validation\Rule;

class PayoutRequest extends CmsRequest
{
    public function rules(): array
    {
        $creating = ! $this->route('payout');

        return [
            'coach_id' => [$creating ? 'required' : 'prohibited', 'integer', BelongsToTenant::for(Coach::class)],
            'period' => [$creating ? 'required' : 'sometimes', 'string', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'amount' => [$creating ? 'required' : 'sometimes', 'numeric', 'min:0.01', 'max:9999999'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
            'status' => ['sometimes', Rule::in(CoachPayout::STATUSES)],
            'reference' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
