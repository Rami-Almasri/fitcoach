<?php

namespace App\Http\Requests\Gamification;

use App\Models\Leaderboard;
use App\Rules\TranslatableText;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LeaderboardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, new TranslatableText(120)],
            'metric' => [$req, Rule::in(Leaderboard::METRICS)],
            'period' => [$req, Rule::in(Leaderboard::PERIODS)],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
