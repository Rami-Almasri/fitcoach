<?php

namespace App\Http\Requests\Library;

use App\Models\BodyRegion;
use App\Models\MuscleGroup;
use App\Rules\BelongsToTenant;
use App\Rules\Translatable;
use App\Services\Media\MediaService;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class MuscleGroupRequest extends LibraryFormRequest
{
    protected function modelClass(): string
    {
        return MuscleGroup::class;
    }

    public function rules(): array
    {
        return [
            'parent_id' => ['nullable', 'integer', BelongsToTenant::for(MuscleGroup::class, $this->visible())],
            'slug' => $this->slugRules(),
            'name' => [$this->req(), new Translatable(120)],
            'description' => ['nullable', new Translatable(2000, false)],
            'region' => ['nullable', Rule::in(MuscleGroup::REGIONS)],
            'body_side' => ['sometimes', Rule::in(MuscleGroup::BODY_SIDES)],
            'color' => $this->colorRules(),
            'model_identifier' => $this->identifierRules(),
            'recovery_hours' => ['nullable', 'integer', 'min:0', 'max:336'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'image' => MediaService::rules(['image']),
            'remove_image' => ['sometimes', 'boolean'],
            'body_region_ids' => ['sometimes', 'array', 'max:50'],
            'body_region_ids.*' => ['integer', 'distinct', BelongsToTenant::for(BodyRegion::class, $this->visible())],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $parentId = $this->input('parent_id');
            $target = $this->target();
            if (! $parentId || ! $target) {
                return;
            }
            // Prevent cycles: the new parent may not be the muscle itself or one of its descendants.
            $cursor = (int) $parentId;
            for ($depth = 0; $cursor && $depth < 20; $depth++) {
                if ($cursor === $target->id) {
                    $v->errors()->add('parent_id', 'A muscle group cannot be nested under itself or one of its children.');

                    return;
                }
                $cursor = (int) MuscleGroup::withoutGymScope()->whereKey($cursor)->value('parent_id');
            }
        });
    }
}
