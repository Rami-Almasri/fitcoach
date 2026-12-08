<?php

namespace App\Http\Requests\Cms;

use App\Models\Consent;
use Illuminate\Validation\Rule;

class ConsentRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(Consent::TYPES)],
            'accepted' => ['required', 'boolean'],
            'version' => ['nullable', 'string', 'max:32'],
        ];
    }
}
