<?php

namespace App\Http\Resources\Library\Concerns;

use App\Models\BodyRegion;
use App\Models\Equipment;
use App\Models\Exercise;
use App\Models\ExerciseCategory;
use App\Models\MovementPattern;
use App\Models\MuscleGroup;
use Illuminate\Http\Request;

/**
 * Request attributes set by controllers drive optional output:
 *   library.flags        → add can_edit (needs an authenticated user; admin lists/show)
 *   library.translations → add `translations` (admin show/store/update)
 *   library.public       → strip internal fields (public endpoints)
 */
trait LibraryResourceHelpers
{
    /** Permission required to edit each library model (combined with SharedLibrary::isEditableBy). */
    private static array $editPermissions = [
        Exercise::class => 'exercises.update',
        MuscleGroup::class => 'muscles.manage',
        BodyRegion::class => 'muscles.manage',
        Equipment::class => 'equipment.manage',
        ExerciseCategory::class => 'categories.manage',
        MovementPattern::class => 'categories.manage',
    ];

    protected function libraryFlags(Request $request): array
    {
        $flags = ['is_global' => $this->resource->gym_id === null];
        if ($request->attributes->get('library.flags') && ($user = $request->user())) {
            $permission = self::$editPermissions[get_class($this->resource)] ?? null;
            $flags['can_edit'] = $this->resource->isEditableBy($user) && (! $permission || $user->can($permission));
        }

        return $flags;
    }

    protected function translationsFor(Request $request, array $fields): array
    {
        if (! $request->attributes->get('library.translations')) {
            return [];
        }

        $out = [];
        foreach ($fields as $field) {
            $out[$field] = (object) $this->resource->getTranslations($field);
        }

        return ['translations' => $out];
    }

    protected function isPublic(Request $request): bool
    {
        return (bool) $request->attributes->get('library.public');
    }

    /** Translated value, or null instead of an empty string. */
    protected function tr(string $field): ?string
    {
        $value = $this->resource->getTranslation($field, app()->getLocale());

        return $value === '' || $value === null ? null : $value;
    }
}
