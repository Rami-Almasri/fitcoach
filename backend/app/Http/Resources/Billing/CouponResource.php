<?php

namespace App\Http\Resources\Billing;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Coupon */
class CouponResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'description' => $this->description,
            'type' => $this->type,
            'value' => (float) $this->value,
            'currency' => $this->currency,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'expires_at' => $this->expires_at?->toIso8601String(),
            'usage_limit' => $this->usage_limit,
            'per_user_limit' => $this->per_user_limit,
            'times_redeemed' => $this->times_redeemed,
            'applicable_plan_ids' => array_map('intval', $this->applicable_plan_ids ?? []),
            'is_active' => $this->is_active,
            'translations' => ['description' => $this->getTranslations('description')],
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
