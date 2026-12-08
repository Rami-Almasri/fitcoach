<?php

namespace Database\Factories;

use App\Models\ExerciseCategory;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<ExerciseCategory> */
class ExerciseCategoryFactory extends Factory
{
    protected $model = ExerciseCategory::class;

    public function definition(): array
    {
        $name = ucfirst($this->faker->unique()->word()).' Training';

        return [
            'gym_id' => null,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'name' => ['en' => $name, 'ar' => 'فئة '.$name],
            'is_active' => true,
            'sort_order' => 0,
        ];
    }
}
