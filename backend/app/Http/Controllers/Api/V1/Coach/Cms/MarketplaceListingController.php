<?php

namespace App\Http\Controllers\Api\V1\Coach\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\ListingRequest;
use App\Http\Resources\Cms\ListingResource;
use App\Models\Coach;
use App\Models\MarketplaceListing;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Coach → My marketplace programs (permission programs.create, feature marketplace).
 * Lifecycle: draft → submit → pending_review → admin approve → published | reject → rejected → edit → draft; any → archived.
 */
class MarketplaceListingController extends ApiController
{
    public static function coachId(Request $request): int
    {
        $id = Coach::query()->where('user_id', $request->user()->id)->value('id');
        abort_unless($id, 403);

        return (int) $id;
    }

    private function own(Request $request, MarketplaceListing $listing): MarketplaceListing
    {
        abort_unless($listing->coach_id === self::coachId($request), 404);

        return $listing;
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(MarketplaceListing::query()->with('cover')->where('coach_id', self::coachId($request)), $request)
            ->search(['title', 'slug'])
            ->filters(['status' => 'exact'])
            ->sorts(['created_at', 'updated_at', 'sales_count', 'price'], default: '-updated_at');

        return $this->paginated($q->paginate(), ListingResource::class);
    }

    public function store(ListingRequest $request): JsonResponse
    {
        $listing = new MarketplaceListing($request->payload());
        $listing->coach_id = self::coachId($request);
        $listing->currency ??= tenant()->gym()?->currency ?? 'USD';
        $listing->status = 'draft';
        $listing->save();

        return $this->created(new ListingResource($listing->load('cover')));
    }

    public function show(Request $request, MarketplaceListing $listing): JsonResponse
    {
        return $this->success(new ListingResource($this->own($request, $listing)->load('cover')));
    }

    public function update(ListingRequest $request, MarketplaceListing $listing): JsonResponse
    {
        $this->own($request, $listing);
        if (in_array($listing->status, ['published', 'archived'], true)) {
            return $this->error(__('cms.listing_not_editable'), 422);
        }
        $listing->fill($request->payload());
        if (in_array($listing->status, ['rejected', 'pending_review'], true)) {
            $listing->status = 'draft';
        }
        $listing->save();

        return $this->success(new ListingResource($listing->load('cover')), __('api.updated'));
    }

    public function submit(Request $request, MarketplaceListing $listing): JsonResponse
    {
        $this->own($request, $listing);
        if (! in_array($listing->status, ['draft', 'rejected'], true)) {
            return $this->error(__('api.validation_failed'), 422, ['status' => ['Only draft or rejected listings can be submitted.']]);
        }
        if (! $listing->title || ! $listing->description) {
            return $this->error(__('cms.listing_incomplete'), 422);
        }
        $listing->update(['status' => 'pending_review', 'rejection_reason' => null]);

        return $this->success(new ListingResource($listing), __('api.updated'));
    }

    public function archive(Request $request, MarketplaceListing $listing): JsonResponse
    {
        $this->own($request, $listing)->update(['status' => 'archived']);

        return $this->success(new ListingResource($listing), __('api.updated'));
    }

    public function destroy(Request $request, MarketplaceListing $listing): JsonResponse
    {
        $this->own($request, $listing);
        $listing->sales_count > 0 ? $listing->update(['status' => 'archived']) : $listing->delete();

        return $this->noContent();
    }
}
