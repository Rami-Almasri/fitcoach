<?php

namespace App\Http\Resources\Billing;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\GymSubscription */
class GymSubscriptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'gym_id' => $this->gym_id,
            'status' => $this->status,
            'plan' => $this->whenLoaded('plan', fn () => $this->plan ? PlatformPlanResource::make($this->plan)->resolve($request) : null),
            'trial_ends_at' => $this->trial_ends_at?->toIso8601String(),
            'current_period_start' => $this->current_period_start?->toIso8601String(),
            'current_period_end' => $this->current_period_end?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'provider' => $this->provider,
            'provider_customer_id' => $this->provider_customer_id,
            'provider_subscription_id' => $this->provider_subscription_id,
            'notes' => $this->notes,
        ];
    }
}
