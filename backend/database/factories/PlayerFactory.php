<?php

namespace Database\Factories;

use App\Models\Player;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Player> */
class PlayerFactory extends Factory
{
    protected $model = Player::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'gender' => $this->faker->randomElement(['male', 'female']),
            'height_cm' => $this->faker->numberBetween(155, 195),
            'weight_kg' => $this->faker->numberBetween(50, 110),
            'status' => 'active',
            'start_date' => now()->subWeeks(4)->toDateString(),
        ];
    }
}
