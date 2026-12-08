<?php

namespace App\Http\Requests\Library;

use App\Models\BodyRegion;
use App\Models\MuscleGroup;
use App\Rules\BelongsToTenant;
use App\Rules\Translatable;
use Illuminate\Validation\Rule;

class BodyRegionRequest extends LibraryFormRequest
{
    protected function modelClass(): string
    {
        return BodyRegion::class;
    }

    public function rules(): array
    {
        return [
            'slug' => $this->slugRules(),
            'name' => [$this->req(), new Translatable(120)],
            'view' => [$this->req(), Rule::in(BodyRegion::VIEWS)],
            'side' => ['sometimes', Rule::in(BodyRegion::SIDES)],
            'svg_id' => [$this->req(), 'string', 'max:128', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
            'model_identifier' => $this->identifierRules(),
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'muscle_ids' => ['sometimes', 'array', 'max:50'],
            'muscle_ids.*' => ['integer', 'distinct', BelongsToTenant::for(MuscleGroup::class, $this->visible())],
        ];
    }
}
