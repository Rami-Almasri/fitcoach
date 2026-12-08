<?php

namespace App\Http\Requests\Cms;

class DeleteAccountRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'password' => ['required', 'string', 'max:255'],
            'confirm' => ['accepted'],
        ];
    }
}
