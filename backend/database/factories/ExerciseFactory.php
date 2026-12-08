<?php

namespace Database\Factories;

use App\Models\Exercise;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Exercise> */
class ExerciseFactory extends Factory
{
    protected $model = Exercise::class;

    public function definition(): array
    {
        $name = ucwords($this->faker->unique()->words(3, true));

        return [
            'gym_id' => null,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'name' => ['en' => $name, 'ar' => 'تمرين '.$name],
            'description' => ['en' => $this->faker->sentence()],
            'difficulty' => 'beginner',
            'tracking_type' => 'weight_reps',
            'mechanic' => 'compound',
            'laterality' => 'bilateral',
            'force' => 'push',
            'allow_substitution' => true,
            'status' => 'published',
        ];
    }

    public function forGym(int $gymId): static
    {
        return $this->state(['gym_id' => $gymId]);
    }

    public function draft(): static
    {
        return $this->state(['status' => 'draft']);
    }
}
