<?php

namespace App\Http\Requests\Gamification;

use App\Models\Badge;
use App\Rules\TranslatableText;
use App\Services\Gamification\BadgeEvaluator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BadgeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $post = $this->isMethod('post');
        $req = $post ? 'required' : 'sometimes';
        $criteria = BadgeEvaluator::criteriaRules();
        if (! $post) {
            $criteria['criteria'] = ['sometimes', 'array'];
        }

        return array_merge([
            'slug' => [$req, 'string', 'max:80', 'alpha_dash',
                Rule::unique('badges', 'slug')->where(fn ($q) => tenant()->id() ? $q->where('gym_id', tenant()->id()) : $q->whereNull('gym_id'))->ignore($this->route('id'))],
            'name' => [$req, new TranslatableText(120)],
            'description' => ['nullable', new TranslatableText(500)],
            'icon' => ['nullable', 'string', 'max:60'],
            'color' => ['nullable', 'string', 'max:20'],
            'tier' => ['sometimes', Rule::in(Badge::TIERS)],
            'points_reward' => ['sometimes', 'integer', 'between:0,100000'],
            'is_active' => ['sometimes', 'boolean'],
            'is_secret' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ], $criteria);
    }
}
