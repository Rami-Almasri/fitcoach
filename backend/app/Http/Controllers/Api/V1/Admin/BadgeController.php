<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Gamification\BadgeRequest;
use App\Http\Resources\Gamification\BadgeResource;
use App\Models\Badge;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Model;

class BadgeController extends GamificationLibraryController
{
    protected function model(): string
    {
        return Badge::class;
    }

    protected function resource(): string
    {
        return BadgeResource::class;
    }

    protected function request(): string
    {
        return BadgeRequest::class;
    }

    protected function listing(ListQuery $q): ListQuery
    {
        return $q->tap(fn ($b) => $b->withCount('awards'))
            ->search(['slug', 'name'])
            ->filters(['tier' => 'exact', 'is_active' => 'bool', 'is_secret' => 'bool'])
            ->sorts(['sort_order', 'created_at'], default: 'sort_order');
    }

    protected function prepare(array $data, ?Model $model = null): array
    {
        if (isset($data['criteria'])) {
            $data['criteria'] = [
                'metric' => $data['criteria']['metric'],
                'operator' => $data['criteria']['operator'] ?? 'gte',
                'value' => (float) $data['criteria']['value'],
                'period' => $data['criteria']['period'] ?? 'all_time',
            ];
        }

        return $data;
    }
}
