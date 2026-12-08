<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Gamification\PointRuleRequest;
use App\Http\Resources\Gamification\PointRuleResource;
use App\Models\PointRule;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/** Point rules. A gym overrides a platform rule by creating its own row with the same event_key. */
class PointRuleController extends GamificationLibraryController
{
    protected function model(): string
    {
        return PointRule::class;
    }

    protected function resource(): string
    {
        return PointRuleResource::class;
    }

    protected function request(): string
    {
        return PointRuleRequest::class;
    }

    protected function listing(ListQuery $q): ListQuery
    {
        return $q->filters(['event_key' => 'exact', 'is_active' => 'bool'])->sorts(['event_key', 'points', 'created_at'], default: 'event_key');
    }

    public function store(Request $request): JsonResponse
    {
        $key = $request->input('event_key');
        $exists = PointRule::withoutGymScope()->where('event_key', $key)
            ->where(fn ($q) => tenant()->id() ? $q->where('gym_id', tenant()->id()) : $q->whereNull('gym_id'))->exists();
        if ($exists) {
            throw ValidationException::withMessages(['event_key' => [__('validation.unique', ['attribute' => 'event key'])]]);
        }

        return parent::store($request);
    }
}
