<?php

namespace Database\Factories;

use App\Models\Gym;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Gym> */
class GymFactory extends Factory
{
    protected $model = Gym::class;

    public function definition(): array
    {
        $name = $this->faker->unique()->company().' Fitness';

        return [
            'name' => $name,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'email' => $this->faker->companyEmail(),
            'timezone' => 'UTC',
            'currency' => 'USD',
            'locale' => 'en',
            'status' => 'active',
        ];
    }

    public function suspended(): static
    {
        return $this->state(['status' => 'suspended', 'suspended_at' => now()]);
    }
}
