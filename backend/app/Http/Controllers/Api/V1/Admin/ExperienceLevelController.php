<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\ExperienceLevel;

class ExperienceLevelController extends LookupController
{
    protected function model(): string
    {
        return ExperienceLevel::class;
    }

    protected function extraFields(): array
    {
        return ['rank'];
    }
}
