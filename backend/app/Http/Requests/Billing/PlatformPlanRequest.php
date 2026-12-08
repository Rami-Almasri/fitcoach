<?php

namespace App\Http\Requests\Billing;

use App\Models\Feature;
use App\Rules\TranslatableText;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PlatformPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->is_super_admin;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';
        $planId = $this->route('id');

        return [
            'slug' => [$req, 'string', 'max:60', 'alpha_dash', Rule::unique('platform_plans', 'slug')->ignore($planId)],
            'name' => [$req, new TranslatableText(120)],
            'description' => ['nullable', new TranslatableText(2000)],
            'price' => [$req, 'numeric', 'min:0', 'max:99999999'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
            'interval' => [$req, 'in:month,year'],
            'max_coaches' => ['nullable', 'integer', 'min:0'],
            'max_players' => ['nullable', 'integer', 'min:0'],
            'included_modules' => ['nullable', 'array'],
            'included_modules.*' => ['string', Rule::in(Feature::pluck('key')->all())],
            'trial_days' => ['sometimes', 'integer', 'between:0,365'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'provider_price_id' => ['nullable', 'string', 'max:191'],
        ];
    }
}
