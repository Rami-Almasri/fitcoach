<?php

namespace App\Http\Requests\Cms;

use App\Models\AiDraft;
use App\Models\Player;
use App\Rules\BelongsToTenant;
use Illuminate\Validation\Rule;

class AiDraftRequest extends CmsRequest
{
    public function rules(): array
    {
        $type = $this->input('type');
        $needsPlayer = in_array($type, ['progress_summary', 'player_insight'], true);

        return [
            'type' => ['required', Rule::in(AiDraft::TYPES)],
            'player_id' => [$needsPlayer ? 'required' : 'nullable', 'integer', BelongsToTenant::for(Player::class)],
            'input' => ['sometimes', 'array'],
            'input.goal' => ['nullable', 'string', 'max:200'],
            'input.days_per_week' => ['nullable', 'integer', 'between:1,7'],
            'input.session_minutes' => ['nullable', 'integer', 'between:10,240'],
            'input.equipment' => ['nullable', 'array', 'max:30'],
            'input.equipment.*' => ['string', 'max:80'],
            'input.focus' => ['nullable', 'string', 'max:300'],
            'input.reason' => ['nullable', 'string', 'max:300'],
            'input.period_days' => ['nullable', 'integer', 'between:7,365'],
            'input.exercise_id' => [$type === 'exercise_alternatives' ? 'required' : 'nullable', 'integer', Rule::exists('exercises', 'id')],
            'input.notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
