<?php

namespace App\Http\Controllers\Api\V1\Admin\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\BlogPostRequest;
use App\Http\Resources\Cms\BlogPostResource;
use App\Models\BlogPost;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BlogPostController extends ApiController
{
    private const WITH = ['author', 'category', 'tags', 'cover'];

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(BlogPost::query()->with(self::WITH), $request)
            ->search(['slug', 'title', 'excerpt'])
            ->filters([
                'status' => 'exact',
                'category_id' => 'exact',
                'author_id' => 'exact',
                'published_at' => 'date_range',
                'tag_id' => fn ($query, $value) => $query->whereHas('tags', fn ($t) => $t->whereIn('blog_tags.id', (array) $value)),
            ])
            ->sorts(['created_at', 'updated_at', 'published_at', 'views_count', 'slug'], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($q->paginate(), BlogPostResource::class);
    }

    public function store(BlogPostRequest $request): JsonResponse
    {
        $post = DB::transaction(function () use ($request) {
            $data = $request->payload();
            $post = new BlogPost($data);
            $post->author_id = $request->user()->id;
            $post->status ??= 'draft';
            $this->normalizePublishing($post);
            $post->save();
            $post->tags()->sync($request->validated('tag_ids', []));

            return $post;
        });

        return $this->created(new BlogPostResource($post->load(self::WITH)));
    }

    public function show(BlogPost $post): JsonResponse
    {
        return $this->success(new BlogPostResource($post->load(self::WITH)));
    }

    public function update(BlogPostRequest $request, BlogPost $post): JsonResponse
    {
        DB::transaction(function () use ($request, $post) {
            $post->fill($request->payload());
            $this->normalizePublishing($post);
            $post->save();
            if ($request->has('tag_ids')) {
                $post->tags()->sync($request->validated('tag_ids', []));
            }
        });

        return $this->success(new BlogPostResource($post->load(self::WITH)), __('api.updated'));
    }

    public function destroy(BlogPost $post): JsonResponse
    {
        $post->delete();

        return $this->noContent();
    }

    public function restore(int $post): JsonResponse
    {
        $model = BlogPost::onlyTrashed()->findOrFail($post);
        $model->restore();

        return $this->success(new BlogPostResource($model->load(self::WITH)), __('api.restored'));
    }

    /** published without a date → now; a future date on "published" becomes "scheduled". */
    private function normalizePublishing(BlogPost $post): void
    {
        if ($post->status === 'published') {
            $post->published_at ??= now();
            if ($post->published_at->isFuture()) {
                $post->status = 'scheduled';
            }
        }
    }
}
