<?php

namespace App\Http\Controllers\Api\V1\Admin\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\FaqRequest;
use App\Http\Requests\Cms\ReorderRequest;
use App\Http\Resources\Cms\FaqResource;
use App\Models\Faq;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FaqController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(Faq::query()->with('category'), $request)
            ->search(['question', 'answer'])
            ->filters(['status' => 'exact', 'category_id' => 'exact'])
            ->sorts(['order', 'created_at', 'updated_at'], default: 'order');

        return $this->paginated($q->paginate(), FaqResource::class);
    }

    public function store(FaqRequest $request): JsonResponse
    {
        $data = $request->payload();
        $data['order'] ??= (int) Faq::where('category_id', $data['category_id'] ?? null)->max('order') + 1;

        return $this->created(new FaqResource(Faq::create($data)->load('category')));
    }

    public function show(Faq $faq): JsonResponse
    {
        return $this->success(new FaqResource($faq->load('category')));
    }

    public function update(FaqRequest $request, Faq $faq): JsonResponse
    {
        $faq->update($request->payload());

        return $this->success(new FaqResource($faq->load('category')), __('api.updated'));
    }

    public function destroy(Faq $faq): JsonResponse
    {
        $faq->delete();

        return $this->noContent();
    }

    public function reorder(ReorderRequest $request): JsonResponse
    {
        $ids = $request->validated('ids');
        if (Faq::whereIn('id', $ids)->count() !== count($ids)) {
            return $this->error(__('api.validation_failed'), 422, ['ids' => ['One or more ids are invalid.']]);
        }
        DB::transaction(function () use ($ids) {
            foreach (array_values($ids) as $order => $id) {
                Faq::whereKey($id)->update(['order' => $order]);
            }
        });

        return $this->success(null, __('api.updated'));
    }
}
