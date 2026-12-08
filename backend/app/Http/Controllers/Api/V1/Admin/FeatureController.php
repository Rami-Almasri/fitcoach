<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\UpdateFeatureRequest;
use App\Http\Resources\Admin\FeatureResource;
use App\Models\Feature;
use App\Services\Features\FeatureService;
use App\Support\Admin\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Platform feature catalogue (defaults & active state). */
class FeatureController extends AdminController
{
    public function index(Request $request): JsonResponse
    {
        $list = ListQuery::for(Feature::query(), $request)
            ->search(['key', 'name'])
            ->filters(['group' => 'exact', 'is_active' => 'bool', 'default_enabled' => 'bool'])
            ->sorts(['sort_order', 'key', 'group'], default: 'sort_order');

        return $this->paginated($list->paginate(), FeatureResource::class);
    }

    public function update(UpdateFeatureRequest $request, Feature $feature, FeatureService $features): JsonResponse
    {
        $data = $request->validated();
        $old = $feature->only(['default_enabled', 'is_active', 'group', 'sort_order']);
        $feature->fill(array_intersect_key($data, array_flip(['default_enabled', 'is_active', 'group', 'sort_order'])));
        foreach (['name', 'description'] as $attr) {
            if (array_key_exists($attr, $data)) {
                Translatable::fill($feature, $attr, $data[$attr]);
            }
        }
        $feature->save();
        $features->flush();

        $changes = array_intersect_key($feature->getChanges(), $old);
        if ($changes) {
            audit('feature.updated', $feature, ['key' => $feature->key], array_intersect_key($old, $changes), $changes);
        }

        return $this->success(new FeatureResource($feature), __('api.updated'));
    }
}
