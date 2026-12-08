<?php

namespace App\Http\Resources\Billing;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PlatformPlan */
class PlatformPlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'price' => (float) $this->price,
            'currency' => $this->currency,
            'interval' => $this->interval,
            'max_coaches' => $this->max_coaches,
            'max_players' => $this->max_players,
            'included_modules' => $this->included_modules ?? [],
            'trial_days' => $this->trial_days,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'provider_price_id' => $this->provider_price_id,
            'subscriptions_count' => $this->whenCounted('subscriptions'),
            'translations' => ['name' => $this->getTranslations('name'), 'description' => $this->getTranslations('description')],
        ];
    }
}
