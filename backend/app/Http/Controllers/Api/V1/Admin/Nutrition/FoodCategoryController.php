<?php

namespace App\Http\Controllers\Api\V1\Admin\Nutrition;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Nutrition\FoodCategoryRequest;
use App\Http\Resources\Nutrition\FoodCategoryResource;
use App\Models\FoodCategory;
use App\Services\Nutrition\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin food categories (shared library, permission foods.manage). */
class FoodCategoryController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $list = ListQuery::for(FoodCategory::query()->withCount('foods'), $request)
            ->search(['slug', 'name'])
            ->filters(['is_active' => 'bool'])
            ->sorts(['sort_order', 'slug', 'created_at'], 'sort_order');

        return $this->paginated($list->paginate(), FoodCategoryResource::class);
    }

    public function show(int $foodCategoryId): JsonResponse
    {
        $foodCategory = FoodCategory::query()->findOrFail($foodCategoryId);
        return $this->success(new FoodCategoryResource($foodCategory));
    }

    public function store(FoodCategoryRequest $request): JsonResponse
    {
        $data = $request->validated();
        $category = new FoodCategory(collect($data)->except('name')->all());
        if (! tenant()->id()) {
            $category->gym_id = null;
        }
        Translatable::fill($category, 'name', $data['name']);
        $category->save();

        return $this->created(new FoodCategoryResource($category));
    }

    public function update(FoodCategoryRequest $request, int $foodCategoryId): JsonResponse
    {
        $foodCategory = FoodCategory::query()->findOrFail($foodCategoryId);
        abort_unless($foodCategory->isEditableBy($request->user()), 403);
        $data = $request->validated();
        $foodCategory->fill(collect($data)->except('name')->all());
        if (array_key_exists('name', $data)) {
            Translatable::fill($foodCategory, 'name', $data['name']);
        }
        $foodCategory->save();

        return $this->success(new FoodCategoryResource($foodCategory), __('api.updated'));
    }

    public function destroy(Request $request, int $foodCategoryId): JsonResponse
    {
        $foodCategory = FoodCategory::query()->findOrFail($foodCategoryId);
        abort_unless($foodCategory->isEditableBy($request->user()), 403);
        $foodCategory->delete(); // foods keep existing (category_id → NULL)

        return $this->noContent();
    }
}
