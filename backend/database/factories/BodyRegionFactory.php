<?php

namespace Database\Factories;

use App\Models\BodyRegion;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<BodyRegion> */
class BodyRegionFactory extends Factory
{
    protected $model = BodyRegion::class;

    public function definition(): array
    {
        $slug = 'front-'.Str::lower(Str::random(6)).'-left';

        return [
            'gym_id' => null,
            'slug' => $slug,
            'name' => ['en' => 'Region '.$slug, 'ar' => 'منطقة'],
            'view' => 'front',
            'side' => 'left',
            'svg_id' => $slug,
            'is_active' => true,
            'sort_order' => 0,
        ];
    }
}
