<?php

namespace Database\Factories;

use App\Models\MuscleGroup;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<MuscleGroup> */
class MuscleGroupFactory extends Factory
{
    protected $model = MuscleGroup::class;

    public function definition(): array
    {
        $name = ucfirst($this->faker->unique()->word()).' Muscle';

        return [
            'gym_id' => null,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'name' => ['en' => $name, 'ar' => 'عضلة '.$name],
            'region' => 'upper_body',
            'body_side' => 'front',
            'color' => '#E53935',
            'is_active' => true,
            'sort_order' => 0,
        ];
    }
}
