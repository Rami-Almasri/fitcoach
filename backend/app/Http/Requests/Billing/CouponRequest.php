<?php

namespace App\Http\Requests\Billing;

use App\Models\MembershipPlan;
use App\Rules\BelongsToTenant;
use App\Rules\TranslatableText;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CouponRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('code')) {
            $this->merge(['code' => strtoupper(trim((string) $this->input('code')))]);
        }
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';
        $couponId = $this->route('id');

        return [
            'code' => [$req, 'string', 'max:40', 'regex:/^[A-Z0-9_\-]+$/',
                Rule::unique('coupons', 'code')->where('gym_id', tenant()->id())->ignore($couponId)],
            'description' => ['nullable', new TranslatableText(500)],
            'type' => [$req, 'in:percent,fixed'],
            'value' => [$req, 'numeric', 'min:0.01', 'max:99999999', Rule::when($this->input('type') === 'percent', ['max:100'])],
            'currency' => ['nullable', 'string', 'size:3', 'alpha'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'per_user_limit' => ['nullable', 'integer', 'min:1'],
            'applicable_plan_ids' => ['nullable', 'array'],
            'applicable_plan_ids.*' => ['integer', BelongsToTenant::for(MembershipPlan::class)],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
