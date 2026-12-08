<?php

namespace App\Http\Controllers\Api\V1\Admin\Nutrition;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Nutrition\ServingUnitRequest;
use App\Http\Resources\Nutrition\ServingUnitResource;
use App\Models\FoodItem;
use App\Models\ServingUnit;
use App\Services\Nutrition\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin serving units (shared library, permission foods.manage). */
class ServingUnitController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $list = ListQuery::for(ServingUnit::query(), $request)
            ->search(['code', 'name'])
            ->filters(['is_active' => 'bool'])
            ->sorts(['sort_order', 'code', 'created_at'], 'sort_order');

        return $this->paginated($list->paginate(), ServingUnitResource::class);
    }

    public function show(int $servingUnitId): JsonResponse
    {
        $servingUnit = ServingUnit::query()->findOrFail($servingUnitId);
        return $this->success(new ServingUnitResource($servingUnit));
    }

    public function store(ServingUnitRequest $request): JsonResponse
    {
        $data = $request->validated();
        $unit = new ServingUnit(collect($data)->except('name')->all());
        if (! tenant()->id()) {
            $unit->gym_id = null;
        }
        Translatable::fill($unit, 'name', $data['name']);
        $unit->save();

        return $this->created(new ServingUnitResource($unit));
    }

    public function update(ServingUnitRequest $request, int $servingUnitId): JsonResponse
    {
        $servingUnit = ServingUnit::query()->findOrFail($servingUnitId);
        abort_unless($servingUnit->isEditableBy($request->user()), 403);
        $data = $request->validated();
        $servingUnit->fill(collect($data)->except('name')->all());
        if (array_key_exists('name', $data)) {
            Translatable::fill($servingUnit, 'name', $data['name']);
        }
        $servingUnit->save();

        return $this->success(new ServingUnitResource($servingUnit), __('api.updated'));
    }

    public function destroy(Request $request, int $servingUnitId): JsonResponse
    {
        $servingUnit = ServingUnit::query()->findOrFail($servingUnitId);
        abort_unless($servingUnit->isEditableBy($request->user()), 403);
        abort_if(FoodItem::withoutGymScope()->withTrashed()->where('serving_unit_id', $servingUnit->id)->exists(), 422, 'This unit is used by foods.');
        $servingUnit->delete();

        return $this->noContent();
    }
}
