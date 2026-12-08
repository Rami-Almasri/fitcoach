<?php

namespace App\Http\Requests\Communication;

use App\Models\NotificationPreference;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateNotificationPreferencesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $events = array_keys(config('fitcoach_notification_events.events', []));

        return [
            'preferences' => ['required', 'array', 'min:1', 'max:500'],
            'preferences.*.event' => ['required', 'string', Rule::in($events)],
            'preferences.*.channel' => ['required', 'string', Rule::in(NotificationPreference::CHANNELS)],
            'preferences.*.enabled' => ['required', 'boolean'],
        ];
    }
}
