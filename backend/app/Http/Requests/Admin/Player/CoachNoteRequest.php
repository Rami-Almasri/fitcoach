<?php

namespace App\Http\Requests\Admin\Player;

use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CoachNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('notes.manage');
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'body' => [$req, 'string', 'max:10000'],
            'is_pinned' => ['sometimes', 'boolean'],
            'notable_type' => ['sometimes', 'nullable', 'required_with:notable_id', Rule::in(array_keys(Relation::morphMap()))],
            'notable_id' => ['sometimes', 'nullable', 'required_with:notable_type', 'integer', 'min:1'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            $type = $this->input('notable_type');
            $id = $this->input('notable_id');
            if (! $type || ! $id || $v->errors()->hasAny(['notable_type', 'notable_id'])) {
                return;
            }
            $class = Relation::getMorphedModel($type);
            // Global (tenant) scopes apply: records of other gyms do not exist here.
            if (! $class || ! $class::query()->whereKey($id)->exists()) {
                $v->errors()->add('notable_id', __('validation.exists', ['attribute' => 'notable id']));
            }
        });
    }
}
