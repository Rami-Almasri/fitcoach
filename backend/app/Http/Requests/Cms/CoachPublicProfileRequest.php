<?php

namespace App\Http\Requests\Cms;

use App\Rules\Cms\Translatable;

class CoachPublicProfileRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'show_contact' => ['sometimes', 'boolean'],
            'headline' => ['nullable', new Translatable(160)],
        ];
    }
}
