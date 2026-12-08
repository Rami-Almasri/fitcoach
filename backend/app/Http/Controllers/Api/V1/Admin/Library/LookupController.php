<?php

namespace App\Http\Controllers\Api\V1\Admin\Library;

use App\Http\Requests\Library\LookupRequest;
use App\Http\Resources\Library\LookupResource;
use App\Models\Equipment;
use App\Models\ExerciseCategory;
use Illuminate\Http\Request;

/**
 * Admin → equipment (equipment.manage), exercise categories and movement patterns (categories.manage).
 * The model is selected by the route default `library_model` (equipment | categories | patterns).
 */
class LookupController extends LibraryAdminController
{
    protected function modelClass(Request $request): string
    {
        return LookupRequest::MODELS[$request->route('library_model')] ?? abort(404);
    }

    protected function resourceClass(): string
    {
        return LookupResource::class;
    }

    protected function requestClass(): string
    {
        return LookupRequest::class;
    }

    protected function imageFolder(): ?string
    {
        return 'equipment';
    }

    protected function imageColumn(): ?string
    {
        return $this->modelClass(request()) === Equipment::class ? 'image_path' : null;
    }

    protected function scalarFields(): array
    {
        return match ($this->modelClass(request())) {
            Equipment::class => ['weight_applicable', 'is_active', 'sort_order'],
            ExerciseCategory::class => ['icon', 'color', 'is_active', 'sort_order'],
            default => ['is_active', 'sort_order'],
        };
    }
}
