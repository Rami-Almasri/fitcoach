<?php

namespace Database\Factories;

use App\Models\Coach;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Coach> */
class CoachFactory extends Factory
{
    protected $model = Coach::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'slug' => 'coach-'.Str::lower(Str::random(8)),
            'bio' => ['en' => $this->faker->sentence(12)],
            'specialization' => ['en' => 'Strength'],
            'years_experience' => $this->faker->numberBetween(1, 15),
            'status' => 'active',
            'is_public' => true,
        ];
    }
}
