<?php

namespace App\Http\Requests\Cms;

/** Field-level validation against the catalogue happens in IntegrationRegistry::configure(). */
class IntegrationRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'is_enabled' => ['sometimes', 'boolean'],
            'credentials' => ['sometimes', 'array', 'max:20'],
            'settings' => ['sometimes', 'array', 'max:20'],
        ];
    }
}
