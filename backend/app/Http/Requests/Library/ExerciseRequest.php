<?php

namespace App\Http\Requests\Library;

use App\Models\Equipment;
use App\Models\Exercise;
use App\Models\ExerciseCategory;
use App\Models\ExerciseRelation;
use App\Models\MovementPattern;
use App\Models\MuscleGroup;
use App\Rules\BelongsToTenant;
use App\Rules\Translatable;
use App\Rules\VideoUrl;
use App\Services\Media\MediaService;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Create / update an exercise (multipart or JSON). Every translatable text accepts a string or {en, ar}.
 * Pivots: muscles [{id, role, activation}], equipment [id | {id, is_optional}], category_ids [id],
 * relations [{related_exercise_id, type, reason, notes, sort_order}]. Omitted pivots are left unchanged.
 */
class ExerciseRequest extends LibraryFormRequest
{
    protected string $routeKey = 'exercise';

    public const TEXT_FIELDS = [
        'description' => 2000, 'instructions' => 5000, 'setup_instructions' => 5000, 'execution_instructions' => 5000,
        'breathing_instructions' => 2000, 'common_mistakes' => 5000, 'safety_notes' => 5000,
        'seo_title' => 160, 'seo_description' => 320,
    ];

    protected function modelClass(): string
    {
        return Exercise::class;
    }

    protected function prepareForValidation(): void
    {
        // equipment may be a list of ids or of {id, is_optional}
        if (is_array($this->input('equipment'))) {
            $this->merge(['equipment' => collect($this->input('equipment'))
                ->map(fn ($item) => is_array($item) ? $item : ['id' => $item])->values()->all()]);
        }
        if ($this->has('equipment_ids') && ! $this->has('equipment') && is_array($this->input('equipment_ids'))) {
            $this->merge(['equipment' => collect($this->input('equipment_ids'))->map(fn ($id) => ['id' => $id])->values()->all()]);
        }
    }

    public function rules(): array
    {
        $visible = $this->visible();

        $rules = [
            'name' => [$this->req(), new Translatable(150)],
            'slug' => $this->slugRules(),
            'movement_pattern_id' => ['nullable', 'integer', BelongsToTenant::for(MovementPattern::class, $visible)],
            'difficulty' => ['sometimes', Rule::in(Exercise::DIFFICULTIES)],
            'tracking_type' => [$this->isCreate() ? 'required' : 'sometimes', Rule::in(Exercise::TRACKING_TYPES)],
            'mechanic' => ['nullable', Rule::in(Exercise::MECHANICS)],
            'laterality' => ['sometimes', Rule::in(Exercise::LATERALITIES)],
            'force' => ['nullable', Rule::in(Exercise::FORCES)],
            'allow_substitution' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(Exercise::STATUSES)],
            'video_url' => ['nullable', 'string', new VideoUrl],
            'thumbnail' => MediaService::rules(['image']),
            'remove_thumbnail' => ['sometimes', 'boolean'],

            'muscles' => ['sometimes', 'array', 'max:30'],
            'muscles.*.id' => ['required', 'integer', 'distinct', BelongsToTenant::for(MuscleGroup::class, $visible)],
            'muscles.*.role' => ['required', Rule::in(Exercise::MUSCLE_ROLES)],
            'muscles.*.activation' => ['nullable', 'integer', 'min:0', 'max:100'],

            'equipment' => ['sometimes', 'array', 'max:20'],
            'equipment.*.id' => ['required', 'integer', 'distinct', BelongsToTenant::for(Equipment::class, $visible)],
            'equipment.*.is_optional' => ['sometimes', 'boolean'],

            'category_ids' => ['sometimes', 'array', 'max:20'],
            'category_ids.*' => ['integer', 'distinct', BelongsToTenant::for(ExerciseCategory::class, $visible)],

            'relations' => ['sometimes', 'array', 'max:60'],
            'relations.*.related_exercise_id' => ['required', 'integer', BelongsToTenant::for(Exercise::class, $visible)],
            'relations.*.type' => ['required', Rule::in(Exercise::RELATION_TYPES)],
            'relations.*.reason' => ['nullable', Rule::in(ExerciseRelation::REASONS)],
            'relations.*.notes' => ['nullable', new Translatable(500, false)],
            'relations.*.sort_order' => ['nullable', 'integer', 'min:0', 'max:10000'],
        ];

        foreach (self::TEXT_FIELDS as $field => $max) {
            $rules[$field] = ['nullable', new Translatable($max, false)];
        }

        return $rules;
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $relations = $this->input('relations');
            if (! is_array($relations)) {
                return;
            }
            $selfId = $this->target()?->id;
            $seen = [];
            foreach ($relations as $i => $relation) {
                $relatedId = (int) ($relation['related_exercise_id'] ?? 0);
                if ($selfId && $relatedId === $selfId) {
                    $v->errors()->add("relations.{$i}.related_exercise_id", 'An exercise cannot be related to itself.');
                }
                $key = $relatedId.'|'.($relation['type'] ?? '');
                if (isset($seen[$key])) {
                    $v->errors()->add("relations.{$i}.related_exercise_id", 'Duplicate relation.');
                }
                $seen[$key] = true;
            }
        });
    }
}
