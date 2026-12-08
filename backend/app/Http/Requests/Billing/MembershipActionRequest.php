<?php

namespace App\Http\Requests\Billing;

use App\Models\MembershipPlan;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;

/** Validation for membership lifecycle actions (route name decides the action). */
class MembershipActionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $action = $this->route()?->getActionMethod();

        return match ($action) {
            'changePlan' => [
                'plan_id' => ['required', 'integer', BelongsToTenant::for(MembershipPlan::class, fn ($q) => $q->where('is_active', true))],
                'price' => ['nullable', 'numeric', 'min:0', 'max:99999999'],
            ],
            'pause' => [
                'resume_at' => ['nullable', 'date', 'after:now'],
                'reason' => ['nullable', 'string', 'max:500'],
            ],
            'cancel' => [
                'immediately' => ['required', 'boolean'],
                'reason' => ['nullable', 'string', 'max:500'],
            ],
            'renew' => [
                'payment_mode' => ['required', 'in:manual,pending'],
                'method' => ['nullable', 'string', 'in:cash,bank_transfer,card_terminal,cheque,other'],
                'paid_at' => ['nullable', 'date', 'before_or_equal:now'],
            ],
            'extend' => [
                'days' => ['required', 'integer', 'between:1,3650'],
                'reason' => ['nullable', 'string', 'max:500'],
            ],
            default => [],
        };
    }
}
