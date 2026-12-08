<?php

namespace App\Http\Requests\Communication;

use App\Models\PushSubscription;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PushSubscriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(PushSubscription::TYPES)],
            // Web Push: endpoint URL; FCM/APNs: device token.
            'endpoint' => ['required', 'string', 'max:2048', Rule::when($this->input('type') === 'webpush', ['url:https'])],
            'keys' => ['nullable', 'array', Rule::requiredIf($this->input('type') === 'webpush')],
            'keys.p256dh' => ['required_with:keys', 'string', 'max:255'],
            'keys.auth' => ['required_with:keys', 'string', 'max:255'],
            'device_name' => ['nullable', 'string', 'max:120'],
        ];
    }
}
