<?php

namespace App\Http\Controllers\Api\V1\Admin\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\ReorderRequest;
use App\Http\Requests\Cms\TaxonomyRequest;
use App\Http\Resources\Cms\TaxonomyResource;
use App\Models\BlogCategory;
use App\Models\BlogTag;
use App\Models\FaqCategory;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** CRUD for FAQ categories, blog categories and blog tags (route default `taxonomy`). */
class TaxonomyController extends ApiController
{
    private const MODELS = [
        'faq_category' => [FaqCategory::class, 'faqs'],
        'blog_category' => [BlogCategory::class, 'posts'],
        'blog_tag' => [BlogTag::class, 'posts'],
    ];

    private function model(Request $request): array
    {
        return self::MODELS[$request->route('taxonomy')] ?? abort(404);
    }

    private function query(Request $request): Builder
    {
        [$class, $count] = $this->model($request);

        return $class::query()->withCount($count);
    }

    public function index(Request $request): JsonResponse
    {
        [$class] = $this->model($request);
        $sorts = $class === BlogTag::class ? ['created_at', 'slug'] : ['order', 'created_at', 'slug'];
        $q = ListQuery::for($this->query($request), $request)
            ->search(['slug', 'name'])
            ->sorts($sorts, default: $class === BlogTag::class ? 'slug' : 'order');

        return $this->paginated($q->paginate(), TaxonomyResource::class);
    }

    public function store(TaxonomyRequest $request): JsonResponse
    {
        [$class, $count] = $this->model($request);
        $model = $class::create($request->payload());

        return $this->created(new TaxonomyResource($model->loadCount($count)));
    }

    public function show(Request $request, int $id): JsonResponse
    {
        return $this->success(new TaxonomyResource($this->query($request)->findOrFail($id)));
    }

    public function update(TaxonomyRequest $request, int $id): JsonResponse
    {
        $model = $this->query($request)->findOrFail($id);
        $model->update($request->payload());

        return $this->success(new TaxonomyResource($model), __('api.updated'));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->query($request)->findOrFail($id)->delete();

        return $this->noContent();
    }

    public function reorder(ReorderRequest $request): JsonResponse
    {
        [$class] = $this->model($request);
        abort_if($class === BlogTag::class, 404);
        $ids = $request->validated('ids');
        if ($class::whereIn('id', $ids)->count() !== count($ids)) {
            return $this->error(__('api.validation_failed'), 422, ['ids' => ['One or more ids are invalid.']]);
        }
        DB::transaction(function () use ($ids, $class) {
            foreach (array_values($ids) as $order => $id) {
                $class::whereKey($id)->update(['order' => $order]);
            }
        });

        return $this->success(null, __('api.updated'));
    }
}
