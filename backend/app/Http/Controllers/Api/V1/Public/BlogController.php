<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Cms\PublicBlogPostResource;
use App\Http\Resources\Cms\TaxonomyResource;
use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Models\BlogTag;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public blog. Scheduled posts become visible automatically once published_at <= now (query-time). */
class BlogController extends ApiController
{
    private const WITH = ['author', 'category', 'tags', 'cover'];

    /** GET /public/blog/posts?category=slug&tag=slug&search=&page= */
    public function index(Request $request): JsonResponse
    {
        $query = BlogPost::query()->live()->with(self::WITH)
            ->when($request->query('category'), fn ($q, $slug) => $q->whereHas('category', fn ($c) => $c->where('slug', $slug)))
            ->when($request->query('tag'), fn ($q, $slug) => $q->whereHas('tags', fn ($t) => $t->where('blog_tags.slug', $slug)));

        $q = ListQuery::for($query, $request)
            ->search(['title', 'excerpt', 'content'])
            ->sorts(['published_at', 'views_count'], default: '-published_at');

        return $this->paginated($q->paginate(), PublicBlogPostResource::class);
    }

    /** GET /public/blog/posts/{slug} — increments views; includes up to 3 related posts. */
    public function show(string $slug): JsonResponse
    {
        $post = BlogPost::query()->live()->with(self::WITH)->where('slug', $slug)->firstOrFail();
        BlogPost::withoutGymScope()->whereKey($post->id)->increment('views_count');
        $post->views_count++;

        $tagIds = $post->tags->pluck('id');
        $related = BlogPost::query()->live()->with(self::WITH)->whereKeyNot($post->id)
            ->where(fn ($q) => $q->when($post->category_id, fn ($q) => $q->where('category_id', $post->category_id))
                ->orWhereHas('tags', fn ($t) => $t->whereIn('blog_tags.id', $tagIds)))
            ->orderByDesc('published_at')->limit(3)->get();

        if ($related->count() < 3) {
            $related = $related->merge(BlogPost::query()->live()->with(self::WITH)->whereKeyNot($post->id)
                ->whereNotIn('id', $related->pluck('id'))->orderByDesc('published_at')->limit(3 - $related->count())->get());
        }

        $relatedData = PublicBlogPostResource::collection($related)->resolve(request());

        return $this->success((new PublicBlogPostResource($post))->detailed($relatedData));
    }

    public function categories(): JsonResponse
    {
        $cats = BlogCategory::query()->withCount(['posts' => fn ($q) => $q->live()])->orderBy('order')->limit(200)->get();

        return $this->success(TaxonomyResource::collection($cats)->resolve(request()));
    }

    public function tags(): JsonResponse
    {
        $tags = BlogTag::query()->withCount(['posts' => fn ($q) => $q->live()])->orderBy('slug')->limit(500)->get()
            ->filter(fn ($t) => $t->posts_count > 0)->values();

        return $this->success(TaxonomyResource::collection($tags)->resolve(request()));
    }
}
