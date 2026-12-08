<?php

namespace App\Http\Controllers\Api\V1\Admin\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\CmsPageRequest;
use App\Http\Requests\Cms\ReorderRequest;
use App\Http\Resources\Cms\CmsPageResource;
use App\Models\CmsPage;
use App\Services\Cms\PageService;
use App\Services\Cms\SectionResolver;
use App\Services\Cms\SectionSchemaRegistry;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin → Website → Pages (permission cms.manage, feature cms). */
class PageController extends ApiController
{
    public function __construct(private PageService $pages)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(CmsPage::query()->withCount('sections'), $request)
            ->search(['slug', 'title'])
            ->filters(['status' => 'exact', 'type' => 'exact', 'show_in_nav' => 'bool'])
            ->sorts(['created_at', 'updated_at', 'slug', 'nav_order', 'published_at'], default: '-updated_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($q->paginate(), CmsPageResource::class);
    }

    public function store(CmsPageRequest $request): JsonResponse
    {
        $page = $this->pages->save(new CmsPage(), $request->attributesForPage(), $request->sections(), $request->user());

        return $this->created(new CmsPageResource($page));
    }

    public function show(CmsPage $page): JsonResponse
    {
        return $this->success(new CmsPageResource($page->load('sections')));
    }

    public function update(CmsPageRequest $request, CmsPage $page): JsonResponse
    {
        $page = $this->pages->save($page, $request->attributesForPage(), $request->sections(), $request->user());

        return $this->success(new CmsPageResource($page), __('api.updated'));
    }

    public function destroy(CmsPage $page): JsonResponse
    {
        $page->delete();

        return $this->noContent();
    }

    public function restore(int $page): JsonResponse
    {
        $model = CmsPage::onlyTrashed()->findOrFail($page);
        $model->restore();

        return $this->success(new CmsPageResource($model->load('sections')), __('api.restored'));
    }

    public function duplicate(Request $request, CmsPage $page): JsonResponse
    {
        return $this->created(new CmsPageResource($this->pages->duplicate($page, $request->user())));
    }

    public function reorderSections(ReorderRequest $request, CmsPage $page): JsonResponse
    {
        $this->pages->reorder($page, $request->validated('ids'));

        return $this->success(new CmsPageResource($page->load('sections')), __('api.updated'));
    }

    /** Preview token + the fully resolved payload (drafts included) as the public site would render it. */
    public function preview(CmsPage $page, SectionResolver $resolver): JsonResponse
    {
        $token = $this->pages->previewToken($page);
        $gym = tenant()->gym();

        return $this->success([
            'token' => $token['token'],
            'expires_at' => $token['expires_at'],
            'public_endpoint' => url('/api/v1/public/pages/'.$page->slug).'?gym='.urlencode($gym->slug).'&preview_token='.$token['token'],
            'page' => $resolver->page($page->load('sections'), $gym),
        ]);
    }

    /** Section type schemas for the page builder. */
    public function sectionTypes(SectionSchemaRegistry $registry): JsonResponse
    {
        return $this->success($registry->describe());
    }
}
