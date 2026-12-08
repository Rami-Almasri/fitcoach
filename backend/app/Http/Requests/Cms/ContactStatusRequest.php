<?php

namespace App\Http\Requests\Cms;

use App\Models\ContactMessage;
use Illuminate\Validation\Rule;

class ContactStatusRequest extends CmsRequest
{
    public function rules(): array
    {
        return ['status' => ['required', Rule::in(ContactMessage::STATUSES)]];
    }
}
