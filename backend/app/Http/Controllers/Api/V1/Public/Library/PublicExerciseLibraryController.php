<?php

namespace App\Http\Controllers\Api\V1\Public\Library;

use App\Http\Controllers\Api\V1\Shared\Library\ExerciseLibraryController;
use Illuminate\Http\Request;

/**
 * Unauthenticated library endpoints for the public Muscle Explorer & exercise pages.
 * Tenant = ?gym={slug} (ResolvePublicGym) → platform content + that gym's content; published only;
 * internal fields (status, usage, gym ids, can_edit, personal history) are stripped.
 */
class PublicExerciseLibraryController extends ExerciseLibraryController
{
    protected function isPublic(): bool
    {
        return true;
    }

    protected function isManager(Request $request): bool
    {
        return false;
    }
}
