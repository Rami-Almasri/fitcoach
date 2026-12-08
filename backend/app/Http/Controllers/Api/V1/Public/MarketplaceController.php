<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Cms\PublicListingResource;
use App\Http\Resources\Cms\ReviewResource;
use App\Models\MarketplaceListing;
use App\Models\ProgramReview;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public marketplace browsing (feature `marketplace`). */
class MarketplaceController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = MarketplaceListing::query()->published()->with(['cover', 'coach.user'])
            ->when($request->query('coach'), fn ($q, $slug) => $q->whereHas('coach', fn ($c) => $c->where('slug', $slug)));

        $q = ListQuery::for($query, $request)
            ->search(['title', 'description'])
            ->filters(['difficulty' => 'exact', 'price' => 'number_range', 'duration_weeks' => 'number_range'])
            ->sorts(['published_at', 'price', 'rating_avg', 'sales_count'], default: '-published_at');

        return $this->paginated($q->paginate(), PublicListingResource::class);
    }

    public function show(string $slug): JsonResponse
    {
        $listing = MarketplaceListing::query()->published()->with(['cover', 'coach.user'])->where('slug', $slug)->firstOrFail();

        $reviews = ProgramReview::query()->with('user')
            ->where('listing_id', $listing->id)->where('status', 'approved')
            ->latest()->limit(20)->get()
            ->map(fn ($r) => ReviewResource::publicArray($r))->all();

        return $this->success((new PublicListingResource($listing))->detailed($reviews));
    }

    /** Paginated approved reviews for a listing. */
    public function reviews(Request $request, string $slug): JsonResponse
    {
        $listing = MarketplaceListing::query()->published()->where('slug', $slug)->firstOrFail();
        $perPage = max(1, min(100, (int) $request->query('per_page', 20)));
        $page = ProgramReview::query()->with('user')->where('listing_id', $listing->id)->where('status', 'approved')
            ->latest()->paginate($perPage);
        $page->setCollection($page->getCollection()->map(fn ($r) => ReviewResource::publicArray($r)));

        return $this->paginated($page);
    }
}
