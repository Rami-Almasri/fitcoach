<?php

namespace App\Http\Requests\Cms;

class ModerationRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'action' => ['required', 'in:approve,reject'],
            'reason' => ['nullable', 'required_if:action,reject', 'string', 'max:500'],
        ];
    }
}
