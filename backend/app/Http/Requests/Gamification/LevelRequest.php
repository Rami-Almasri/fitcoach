<?php

namespace App\Http\Requests\Gamification;

use App\Rules\TranslatableText;
use Illuminate\Foundation\Http\FormRequest;

class LevelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'number' => [$req, 'integer', 'between:1,1000'],
            'name' => [$req, new TranslatableText(80)],
            'min_xp' => [$req, 'integer', 'min:0'],
            'icon' => ['nullable', 'string', 'max:60'],
            'color' => ['nullable', 'string', 'max:20', 'regex:/^#?[0-9a-fA-F]{3,8}$/'],
        ];
    }
}
