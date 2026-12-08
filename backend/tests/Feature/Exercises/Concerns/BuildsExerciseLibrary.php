<?php

namespace Tests\Feature\Exercises\Concerns;

use App\Models\Equipment;
use App\Models\Exercise;
use App\Models\ExerciseCategory;
use App\Models\Gym;
use App\Models\MuscleGroup;
use App\Support\Tenancy\TenantContext;

trait BuildsExerciseLibrary
{
    /** Platform exercise (gym_id NULL) with optional muscles [[MuscleGroup, role, activation]] and equipment. */
    protected function platformExercise(array $attrs = [], array $muscles = [], array $equipment = []): Exercise
    {
        return $this->makeExercise(null, $attrs, $muscles, $equipment);
    }

    protected function gymExercise(Gym $gym, array $attrs = [], array $muscles = [], array $equipment = []): Exercise
    {
        return $this->makeExercise($gym->id, $attrs, $muscles, $equipment);
    }

    protected function makeExercise(?int $gymId, array $attrs, array $muscles, array $equipment): Exercise
    {
        $tenant = app(TenantContext::class);
        $tenant->bypass();
        try {
            $exercise = Exercise::factory()->create(['gym_id' => $gymId] + $attrs);
            $exercise->muscles()->sync(collect($muscles)->mapWithKeys(fn ($m) => [$m[0]->id => ['role' => $m[1] ?? 'primary', 'activation' => $m[2] ?? null]])->all());
            $exercise->equipment()->sync(collect($equipment)->pluck('id')->all());
        } finally {
            $tenant->clear();
        }

        return $exercise;
    }

    protected function muscle(array $attrs = []): MuscleGroup
    {
        return MuscleGroup::factory()->create($attrs);
    }

    protected function equipmentItem(array $attrs = []): Equipment
    {
        return Equipment::factory()->create($attrs);
    }

    protected function category(array $attrs = []): ExerciseCategory
    {
        return ExerciseCategory::factory()->create($attrs);
    }
}
