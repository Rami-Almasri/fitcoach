<?php

namespace App\Http\Requests\Gamification;

use App\Models\PointRule;
use App\Rules\TranslatableText;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PointRuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'event_key' => [$req, Rule::in(PointRule::EVENTS)],
            'name' => ['nullable', new TranslatableText(120)],
            'points' => [$req, 'integer', 'between:-100000,100000'],
            'xp' => [$req, 'integer', 'between:0,100000'],
            'daily_cap' => ['nullable', 'integer', 'between:1,1000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
