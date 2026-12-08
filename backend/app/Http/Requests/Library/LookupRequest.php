<?php

namespace App\Http\Requests\Library;

use App\Models\Equipment;
use App\Models\ExerciseCategory;
use App\Models\MovementPattern;
use App\Rules\Translatable;
use App\Services\Media\MediaService;

/**
 * Equipment / exercise category / movement pattern writes. The concrete model is chosen by the route's
 * `library_model` default (set in routes/api/v1/exercises.php).
 */
class LookupRequest extends LibraryFormRequest
{
    public const MODELS = [
        'equipment' => Equipment::class,
        'categories' => ExerciseCategory::class,
        'patterns' => MovementPattern::class,
    ];

    protected function modelClass(): string
    {
        return self::MODELS[$this->route('library_model')] ?? abort(404);
    }

    public function rules(): array
    {
        $rules = [
            'slug' => $this->slugRules(),
            'name' => [$this->req(), new Translatable(120)],
            'description' => ['nullable', new Translatable(2000, false)],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ];

        $class = $this->modelClass();
        if ($class === Equipment::class) {
            $rules += [
                'weight_applicable' => ['sometimes', 'boolean'],
                'image' => MediaService::rules(['image']),
                'remove_image' => ['sometimes', 'boolean'],
            ];
        }
        if ($class === ExerciseCategory::class) {
            $rules += [
                'icon' => ['nullable', 'string', 'max:64', 'regex:/^[A-Za-z0-9_\-:]+$/'],
                'color' => $this->colorRules(),
            ];
        }

        return $rules;
    }
}
