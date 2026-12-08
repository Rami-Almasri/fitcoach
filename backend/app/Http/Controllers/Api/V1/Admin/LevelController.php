<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Gamification\LevelRequest;
use App\Http\Resources\Gamification\LevelResource;
use App\Models\Level;
use App\Support\Listing\ListQuery;

/** Levels (XP thresholds). Defining any gym level makes the gym use only its own level set. */
class LevelController extends GamificationLibraryController
{
    protected function model(): string
    {
        return Level::class;
    }

    protected function resource(): string
    {
        return LevelResource::class;
    }

    protected function request(): string
    {
        return LevelRequest::class;
    }

    protected function listing(ListQuery $q): ListQuery
    {
        return $q->search(['name'])->sorts(['min_xp', 'number'], default: 'min_xp');
    }
}
