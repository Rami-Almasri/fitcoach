<?php

namespace App\Http\Requests\Library;

use Illuminate\Foundation\Http\FormRequest;

/** {ids: [3, 1, 2]} → sort_order 0,1,2 in that order (only rows the user may edit are touched). */
class ReorderRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
        ];
    }
}
