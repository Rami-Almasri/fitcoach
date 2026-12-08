<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Billing\CouponRequest;
use App\Http\Resources\Billing\CouponResource;
use App\Models\Coupon;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(Coupon::query(), $request)
            ->search(['code'])
            ->filters(['is_active' => 'bool', 'type' => 'exact', 'expires_at' => 'date_range'])
            ->sorts(['created_at', 'code', 'expires_at', 'times_redeemed'], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($q->paginate(), CouponResource::class);
    }

    public function store(CouponRequest $request): JsonResponse
    {
        $data = $request->validated();
        if (isset($data['currency'])) {
            $data['currency'] = strtoupper($data['currency']);
        } elseif (($data['type'] ?? null) === 'fixed') {
            $data['currency'] = tenant()->gym()?->currency;
        }

        return $this->created(CouponResource::make(Coupon::create($data)));
    }

    public function show(int $id): JsonResponse
    {
        return $this->success(CouponResource::make(Coupon::withTrashed()->findOrFail($id)));
    }

    public function update(CouponRequest $request, int $id): JsonResponse
    {
        $coupon = Coupon::findOrFail($id);
        $coupon->update($request->validated());

        return $this->success(CouponResource::make($coupon->fresh()), __('api.updated'));
    }

    public function destroy(int $id): JsonResponse
    {
        Coupon::findOrFail($id)->delete();

        return $this->noContent();
    }
}
