<?php

namespace App\Http\Controllers\Api\V1\Admin\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\ModerationRequest;
use App\Http\Requests\Cms\PayoutRequest;
use App\Http\Resources\Cms\ListingResource;
use App\Http\Resources\Cms\PurchaseResource;
use App\Http\Resources\Cms\ReviewResource;
use App\Models\CoachPayout;
use App\Models\MarketplaceListing;
use App\Models\ProgramPurchase;
use App\Models\ProgramReview;
use App\Services\Marketplace\MarketplaceService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin → Marketplace: moderation of listings & reviews, purchases (manual confirmation), coach payouts. Permission cms.manage. */
class MarketplaceAdminController extends ApiController
{
    public function listings(Request $request): JsonResponse
    {
        $q = ListQuery::for(MarketplaceListing::query()->with(['coach.user', 'cover']), $request)
            ->search(['title', 'slug'])
            ->filters(['status' => 'exact', 'coach_id' => 'exact'])
            ->sorts(['created_at', 'updated_at', 'sales_count', 'price', 'rating_avg'], default: '-updated_at');

        return $this->paginated($q->paginate(), ListingResource::class, [
            'pending_review' => MarketplaceListing::where('status', 'pending_review')->count(),
        ]);
    }

    public function moderateListing(ModerationRequest $request, MarketplaceListing $listing): JsonResponse
    {
        if (! in_array($listing->status, ['pending_review', 'published', 'rejected'], true)) {
            return $this->error(__('api.validation_failed'), 422, ['status' => ['This listing is not awaiting moderation.']]);
        }
        $approve = $request->validated('action') === 'approve';
        $listing->update([
            'status' => $approve ? 'published' : 'rejected',
            'rejection_reason' => $approve ? null : $request->validated('reason'),
            'published_at' => $approve ? ($listing->published_at ?? now()) : $listing->published_at,
            'moderated_by' => $request->user()->id,
            'moderated_at' => now(),
        ]);

        return $this->success(new ListingResource($listing->load(['coach.user', 'cover'])), __('api.updated'));
    }

    public function reviews(Request $request): JsonResponse
    {
        $q = ListQuery::for(ProgramReview::query()->with(['listing', 'user']), $request)
            ->search(['title', 'body'])
            ->filters(['status' => 'exact', 'listing_id' => 'exact', 'rating' => 'exact'])
            ->sorts(['created_at', 'rating'], default: '-created_at');

        return $this->paginated($q->paginate(), ReviewResource::class);
    }

    public function moderateReview(ModerationRequest $request, ProgramReview $review): JsonResponse
    {
        $review->update([
            'status' => $request->validated('action') === 'approve' ? 'approved' : 'rejected',
            'moderated_by' => $request->user()->id,
            'moderated_at' => now(),
        ]);
        MarketplaceListing::withTrashed()->find($review->listing_id)?->recalculateRating();

        return $this->success(new ReviewResource($review->load(['listing', 'user'])), __('api.updated'));
    }

    public function purchases(Request $request): JsonResponse
    {
        $q = ListQuery::for(ProgramPurchase::query()->with(['listing', 'user']), $request)
            ->search(['reference', 'user.email', 'user.name'])
            ->filters(['status' => 'exact', 'listing_id' => 'exact', 'created_at' => 'date_range'])
            ->sorts(['created_at', 'purchased_at', 'price'], default: '-created_at');

        return $this->paginated($q->paginate(), PurchaseResource::class);
    }

    /** Staff confirms a manual payment → access granted (+ program assignment when linked). */
    public function confirmPurchase(ProgramPurchase $purchase, MarketplaceService $marketplace): JsonResponse
    {
        if ($purchase->status !== 'pending') {
            return $this->error(__('api.validation_failed'), 422, ['status' => ['Only pending purchases can be confirmed.']]);
        }
        $marketplace->markPaid($purchase);

        return $this->success(new PurchaseResource($purchase->fresh(['listing', 'user'])), __('api.updated'));
    }

    public function refundPurchase(ProgramPurchase $purchase, MarketplaceService $marketplace): JsonResponse
    {
        if ($purchase->status !== 'paid') {
            return $this->error(__('api.validation_failed'), 422, ['status' => ['Only paid purchases can be refunded.']]);
        }
        $marketplace->refund($purchase);

        return $this->success(new PurchaseResource($purchase->fresh(['listing', 'user'])), __('api.updated'));
    }

    public function payouts(Request $request): JsonResponse
    {
        $q = ListQuery::for(CoachPayout::query()->with('coach.user'), $request)
            ->filters(['status' => 'exact', 'coach_id' => 'exact', 'period' => 'exact'])
            ->sorts(['created_at', 'period', 'amount'], default: '-period');

        return $this->paginated($q->paginate(), null);
    }

    public function storePayout(PayoutRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['currency'] = strtoupper($data['currency'] ?? tenant()->gym()?->currency ?? 'USD');
        if (($data['status'] ?? 'pending') === 'paid') {
            $data['paid_at'] = now();
        }

        return $this->created(CoachPayout::create($data)->toArray());
    }

    public function updatePayout(PayoutRequest $request, CoachPayout $payout): JsonResponse
    {
        $data = $request->validated();
        if (($data['status'] ?? null) === 'paid' && $payout->status !== 'paid') {
            $data['paid_at'] = now();
        } elseif (($data['status'] ?? null) === 'pending') {
            $data['paid_at'] = null;
        }
        $payout->update($data);

        return $this->success($payout->toArray(), __('api.updated'));
    }
}
