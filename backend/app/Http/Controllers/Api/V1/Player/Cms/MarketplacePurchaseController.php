<?php

namespace App\Http\Controllers\Api\V1\Player\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\ReviewRequest;
use App\Http\Resources\Cms\PurchaseResource;
use App\Http\Resources\Cms\ReviewResource;
use App\Models\MarketplaceListing;
use App\Models\ProgramPurchase;
use App\Models\ProgramReview;
use App\Services\Marketplace\MarketplaceService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Player → marketplace purchases and reviews (portal.player, feature marketplace). */
class MarketplacePurchaseController extends ApiController
{
    /** POST /player/marketplace/{listing}/purchase */
    public function purchase(Request $request, MarketplaceListing $listing, MarketplaceService $marketplace): JsonResponse
    {
        $result = $marketplace->purchase($listing, $request->user());
        $purchase = $result['purchase']->load('listing');
        $paid = $purchase->status === 'paid';

        return $this->success([
            'purchase' => (new PurchaseResource($purchase))->resolve($request),
            'payment' => $result['payment'],
        ], $paid ? __('cms.purchase_completed') : __('cms.purchase_pending'), 201);
    }

    /** GET /player/marketplace/purchases */
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(ProgramPurchase::query()->with(['listing', 'review'])->where('user_id', $request->user()->id), $request)
            ->filters(['status' => 'exact'])
            ->sorts(['created_at', 'purchased_at'], default: '-created_at');

        return $this->paginated($q->paginate(), PurchaseResource::class);
    }

    /** POST /player/marketplace/purchases/{purchase}/review — one review per paid purchase; pending moderation. */
    public function review(ReviewRequest $request, ProgramPurchase $purchase): JsonResponse
    {
        abort_unless($purchase->user_id === $request->user()->id, 404);
        if ($purchase->status !== 'paid') {
            return $this->error(__('cms.review_requires_purchase'), 403);
        }
        if (ProgramReview::where('purchase_id', $purchase->id)->exists()) {
            return $this->error(__('cms.review_exists'), 422, ['purchase' => [__('cms.review_exists')]]);
        }

        $review = ProgramReview::create([
            'listing_id' => $purchase->listing_id,
            'user_id' => $request->user()->id,
            'purchase_id' => $purchase->id,
            'rating' => (int) $request->validated('rating'),
            'title' => $request->clean('title'),
            'body' => $request->clean('body'),
            'status' => 'pending',
            'verified_purchase' => true,
        ]);

        return $this->created(new ReviewResource($review), __('cms.review_submitted'));
    }
}
