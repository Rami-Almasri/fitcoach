<?php

namespace App\Http\Controllers\Api\V1\Admin\Nutrition;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Nutrition\FoodItemRequest;
use App\Http\Resources\Nutrition\FoodItemResource;
use App\Models\FoodItem;
use App\Services\Nutrition\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Admin food database (permission foods.manage). Shared library: platform rows (gym_id NULL) are visible to every
 * gym but editable only by super admins; gym admins create/edit their own rows.
 */
class FoodItemController extends ApiController
{
    /** GET /admin/foods?search=&filter[category_id]=&filter[scope]=platform|gym&filter[is_active]=1&trashed=1 */
    public function index(Request $request): JsonResponse
    {
        $query = FoodItem::query()->with(['category', 'servingUnit'])->search($request->query('search'));
        $list = ListQuery::for($query, $request)
            ->filters([
                'category_id' => 'exact',
                'is_active' => 'bool',
                'barcode' => 'exact',
                'scope' => fn ($q, $v) => $v === 'platform' ? $q->whereNull('food_items.gym_id') : ($v === 'gym' ? $q->whereNotNull('food_items.gym_id') : null),
            ])
            ->sorts(['created_at', 'calories', 'protein_g', 'name' => fn ($q, $dir) => $q->orderByRaw("JSON_UNQUOTE(JSON_EXTRACT(food_items.name, '$.\"en\"')) {$dir}")], '-created_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), FoodItemResource::class);
    }

    public function show(int $foodId): JsonResponse
    {
        $food = FoodItem::query()->findOrFail($foodId);
        return $this->success(new FoodItemResource($food->load(['category', 'servingUnit'])));
    }

    public function store(FoodItemRequest $request): JsonResponse
    {
        $data = $request->validated();
        $food = new FoodItem(collect($data)->except('name')->all() + ['created_by' => $request->user()->id]);
        if (! tenant()->id()) {
            $food->gym_id = null; // super admin in platform mode → platform catalogue
        }
        Translatable::fill($food, 'name', $data['name']);
        $food->save();

        return $this->created(new FoodItemResource($food->load(['category', 'servingUnit'])));
    }

    public function update(FoodItemRequest $request, int $foodId): JsonResponse
    {
        $food = FoodItem::query()->findOrFail($foodId);
        abort_unless($food->isEditableBy($request->user()), 403);
        $data = $request->validated();
        $food->fill(collect($data)->except('name')->all());
        if (array_key_exists('name', $data)) {
            Translatable::fill($food, 'name', $data['name']);
        }
        $food->save();

        return $this->success(new FoodItemResource($food->load(['category', 'servingUnit'])), __('api.updated'));
    }

    public function destroy(Request $request, int $foodId): JsonResponse
    {
        $food = FoodItem::query()->findOrFail($foodId);
        abort_unless($food->isEditableBy($request->user()), 403);
        $food->delete();

        return $this->noContent();
    }

    public function restore(Request $request, int $id): JsonResponse
    {
        $food = FoodItem::onlyTrashed()->findOrFail($id);
        abort_unless($food->isEditableBy($request->user()), 403);
        $food->restore();

        return $this->success(new FoodItemResource($food->load(['category', 'servingUnit'])), __('api.restored'));
    }
}
