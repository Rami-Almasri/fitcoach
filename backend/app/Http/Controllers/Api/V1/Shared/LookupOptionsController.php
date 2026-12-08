<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Models\ExperienceLevel;
use App\Models\Language;
use App\Models\TrainingGoal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Select options for any authenticated user of the tenant:
 *   GET /lookups?types=experience_levels,training_goals,languages
 * Active rows only, bounded (max 500 per type).
 */
class LookupOptionsController extends ApiController
{
    public const TYPES = ['experience_levels', 'training_goals', 'languages'];

    public function __invoke(Request $request): JsonResponse
    {
        $requested = array_values(array_intersect(
            explode(',', (string) $request->query('types', implode(',', self::TYPES))),
            self::TYPES
        ));

        $data = [];
        foreach ($requested as $type) {
            $data[$type] = match ($type) {
                'experience_levels' => ExperienceLevel::query()->active()->orderBy('sort_order')->orderBy('id')->limit(500)->get()
                    ->map(fn ($r) => ['id' => $r->id, 'slug' => $r->slug, 'name' => $r->name, 'rank' => $r->rank, 'is_global' => $r->gym_id === null])->all(),
                'training_goals' => TrainingGoal::query()->active()->orderBy('sort_order')->orderBy('id')->limit(500)->get()
                    ->map(fn ($r) => ['id' => $r->id, 'slug' => $r->slug, 'name' => $r->name, 'icon' => $r->icon, 'color' => $r->color, 'is_global' => $r->gym_id === null])->all(),
                'languages' => Language::where('is_active', true)->orderBy('sort_order')->limit(500)->get()
                    ->map(fn ($l) => ['code' => $l->code, 'name' => $l->name, 'native_name' => $l->native_name, 'direction' => $l->direction])->all(),
            };
        }

        return $this->success($data);
    }
}
