<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Nutrition\FoodCategoryResource;
use App\Http\Resources\Nutrition\FoodItemResource;
use App\Http\Resources\Nutrition\ServingUnitResource;
use App\Models\FoodCategory;
use App\Models\FoodItem;
use App\Models\ServingUnit;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Read-only food lookup for logging / plan building (any authenticated tenant user, feature nutrition). */
class FoodController extends ApiController
{
    /** GET /foods?search=&filter[category_id]=&barcode= */
    public function index(Request $request): JsonResponse
    {
        $query = FoodItem::query()->where('is_active', true)->with(['category', 'servingUnit'])
            ->search($request->query('search'))
            ->when($request->query('barcode'), fn ($q, $b) => $q->where('barcode', (string) $b));
        $list = ListQuery::for($query, $request)
            ->filters(['category_id' => 'exact'])
            ->sorts(['calories', 'protein_g', 'created_at', 'name' => fn ($q, $dir) => $q->orderByRaw("JSON_UNQUOTE(JSON_EXTRACT(food_items.name, '$.\"en\"')) {$dir}")], 'name');

        return $this->paginated($list->paginate(), FoodItemResource::class);
    }

    public function show(int $id): JsonResponse
    {
        $food = FoodItem::query()->where('is_active', true)->with(['category', 'servingUnit'])->findOrFail($id);

        return $this->success(new FoodItemResource($food));
    }

    public function categories(Request $request): JsonResponse
    {
        $list = ListQuery::for(FoodCategory::query()->where('is_active', true), $request)->sorts(['sort_order'], 'sort_order');

        return $this->paginated($list->paginate(), FoodCategoryResource::class);
    }

    public function units(Request $request): JsonResponse
    {
        $list = ListQuery::for(ServingUnit::query()->where('is_active', true), $request)->sorts(['sort_order'], 'sort_order');

        return $this->paginated($list->paginate(), ServingUnitResource::class);
    }
}
