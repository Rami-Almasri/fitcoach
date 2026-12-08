<?php

namespace App\Http\Resources\Billing;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\MembershipPlan */
class MembershipPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $admin = $request->is('api/v1/admin/*');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'price' => (float) $this->price,
            'currency' => $this->currency,
            'billing_interval' => $this->billing_interval,
            'interval_count' => $this->interval_count,
            'duration_days' => $this->duration_days,
            'trial_days' => $this->trial_days,
            'features' => $this->localizedFeatures(),
            'included_modules' => $this->included_modules ?? [],
            'max_sessions' => $this->max_sessions,
            'is_recurring' => $this->isRecurring(),
            'self_cancel_allowed' => $this->self_cancel_allowed,
            'is_public' => $this->is_public,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            $this->mergeWhen($admin, fn () => [
                'provider_price_id' => $this->provider_price_id,
                'active_memberships_count' => $this->when(array_key_exists('active_memberships_count', $this->getAttributes()), fn () => (int) $this->active_memberships_count),
                'archived' => $this->deleted_at !== null,
                'deleted_at' => $this->deleted_at?->toIso8601String(),
                'translations' => [
                    'name' => $this->getTranslations('name'),
                    'description' => $this->getTranslations('description'),
                    'features' => $this->features ?? [],
                ],
                'created_at' => $this->created_at?->toIso8601String(),
            ]),
        ];
    }
}
