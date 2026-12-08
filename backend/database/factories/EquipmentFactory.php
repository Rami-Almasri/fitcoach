<?php

namespace Database\Factories;

use App\Models\Equipment;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Equipment> */
class EquipmentFactory extends Factory
{
    protected $model = Equipment::class;

    public function definition(): array
    {
        $name = ucfirst($this->faker->unique()->word()).' Gear';

        return [
            'gym_id' => null,
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
            'name' => ['en' => $name, 'ar' => 'أداة '.$name],
            'weight_applicable' => true,
            'is_active' => true,
            'sort_order' => 0,
        ];
    }
}
