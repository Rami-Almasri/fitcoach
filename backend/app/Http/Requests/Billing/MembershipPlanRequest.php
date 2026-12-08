<?php

namespace App\Http\Requests\Billing;

use App\Models\Feature;
use App\Models\MembershipPlan;
use App\Rules\TranslatableText;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MembershipPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // route middleware: permission:memberships.manage
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, new TranslatableText(120)],
            'description' => ['nullable', new TranslatableText(2000)],
            'price' => [$req, 'numeric', 'min:0', 'max:99999999'],
            'currency' => ['nullable', 'string', 'size:3', 'alpha'],
            'billing_interval' => [$req, Rule::in(MembershipPlan::INTERVALS)],
            'interval_count' => ['sometimes', 'integer', 'between:1,36'],
            'duration_days' => ['nullable', 'integer', 'between:1,3650'],
            'trial_days' => ['sometimes', 'integer', 'between:0,365'],
            'features' => ['nullable', 'array', 'max:30'],
            'features.*' => [new TranslatableText(200)],
            'included_modules' => ['nullable', 'array'],
            'included_modules.*' => ['string', Rule::in(Feature::pluck('key')->all())],
            'max_sessions' => ['nullable', 'integer', 'between:1,10000'],
            'is_public' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'self_cancel_allowed' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'provider_price_id' => ['nullable', 'string', 'max:191'],
        ];
    }

    public function validated($key = null, $default = null)
    {
        $data = parent::validated($key, $default);
        if (is_array($data) && isset($data['currency'])) {
            $data['currency'] = strtoupper($data['currency']);
        }

        return $data;
    }
}
