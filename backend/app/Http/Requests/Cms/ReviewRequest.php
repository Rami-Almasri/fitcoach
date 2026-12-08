<?php

namespace App\Http\Requests\Cms;

use App\Services\Cms\ContentSanitizer;

class ReviewRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'rating' => ['required', 'integer', 'between:1,5'],
            'title' => ['nullable', 'string', 'max:150'],
            'body' => ['nullable', 'string', 'max:3000'],
        ];
    }

    public function clean(string $key): ?string
    {
        $v = ContentSanitizer::text($this->validated($key));

        return $v === '' ? null : $v;
    }
}
