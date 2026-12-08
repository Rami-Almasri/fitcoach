<?php

namespace App\Http\Requests\Billing;

use App\Models\MembershipPlan;
use App\Models\Player;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;

class AssignMembershipRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'player_id' => ['required', 'integer', BelongsToTenant::for(Player::class)],
            'plan_id' => ['required', 'integer', BelongsToTenant::for(MembershipPlan::class, fn ($q) => $q->where('is_active', true))],
            'payment_mode' => ['required', 'in:manual,pending'],
            'method' => ['nullable', 'string', 'in:cash,bank_transfer,card_terminal,cheque,other'],
            'paid_at' => ['nullable', 'date', 'before_or_equal:now'],
            'starts_at' => ['nullable', 'date'],
            'price' => ['nullable', 'numeric', 'min:0', 'max:99999999'],
            'coupon_code' => ['nullable', 'string', 'max:40'],
            'auto_renew' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
