<?php

namespace App\Http\Requests\Cms;

/** Generic ordered id list: {"ids": [3, 1, 2]} */
class ReorderRequest extends CmsRequest
{
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
        ];
    }
}
