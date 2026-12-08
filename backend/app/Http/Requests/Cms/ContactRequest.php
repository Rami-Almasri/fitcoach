<?php

namespace App\Http\Requests\Cms;

/**
 * Public contact form. `website` is a honeypot: humans never fill it (hidden in the UI);
 * the controller silently accepts-and-drops submissions where it is filled.
 */
class ContactRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:filter', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40', 'regex:/^[0-9+() .-]{5,40}$/'],
            'subject' => ['nullable', 'string', 'max:200'],
            'message' => ['required', 'string', 'min:10', 'max:5000'],
            'website' => ['nullable', 'string', 'max:255'], // honeypot
        ];
    }
}
