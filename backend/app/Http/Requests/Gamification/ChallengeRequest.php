<?php

namespace App\Http\Requests\Gamification;

use App\Models\Challenge;
use App\Rules\TranslatableText;
use App\Services\Gamification\ChallengeService;
use App\Services\Media\MediaService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ChallengeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$req, new TranslatableText(150)],
            'description' => ['nullable', new TranslatableText(5000)],
            'cover_image' => MediaService::rules(['image']),
            'metric' => [$req, Rule::in(ChallengeService::metrics())],
            'target_value' => [$req, 'numeric', 'min:0.01', 'max:100000000'],
            'starts_at' => [$req, 'required', 'date'],
            'ends_at' => [$req, 'required', 'date', Rule::when($this->filled('starts_at'), ['after:starts_at'], ['after:now'])],
            'points_reward' => ['sometimes', 'integer', 'between:0,100000'],
            'visibility' => ['sometimes', Rule::in(Challenge::VISIBILITIES)],
            'max_participants' => ['nullable', 'integer', 'between:1,100000'],
            'status' => ['sometimes', Rule::in(Challenge::STATUSES)],
        ];
    }
}
