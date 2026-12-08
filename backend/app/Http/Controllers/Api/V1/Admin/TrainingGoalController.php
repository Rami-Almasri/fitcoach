<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\TrainingGoal;

class TrainingGoalController extends LookupController
{
    protected function model(): string
    {
        return TrainingGoal::class;
    }

    protected function extraFields(): array
    {
        return ['icon', 'color', 'metadata'];
    }
}
