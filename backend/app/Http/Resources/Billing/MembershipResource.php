<?php

namespace App\Http\Resources\Billing;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Membership */
class MembershipResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $admin = $request->is('api/v1/admin/*');

        return [
            'id' => $this->id,
            'status' => $this->status,
            'player' => $this->whenLoaded('player', fn () => PlayerSummary::make($this->player)),
            'plan' => $this->whenLoaded('plan', fn () => $this->plan ? [
                'id' => $this->plan->id,
                'name' => $this->plan->name,
                'billing_interval' => $this->plan->billing_interval,
                'interval_count' => $this->plan->interval_count,
                'self_cancel_allowed' => $this->plan->self_cancel_allowed,
            ] : null),
            'plan_id' => $this->plan_id,
            'price' => (float) $this->price,
            'currency' => $this->currency,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'trial_ends_at' => $this->trial_ends_at?->toIso8601String(),
            'current_period_start' => $this->current_period_start?->toIso8601String(),
            'current_period_end' => $this->current_period_end?->toIso8601String(),
            'days_remaining' => $this->daysRemaining(),
            'cancel_at_period_end' => $this->cancel_at_period_end,
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancellation_reason' => $this->cancellation_reason,
            'paused_at' => $this->paused_at?->toIso8601String(),
            'resume_at' => $this->resume_at?->toIso8601String(),
            'past_due_at' => $this->past_due_at?->toIso8601String(),
            'auto_renew' => $this->auto_renew,
            'provider' => $this->provider,
            'coupon' => $this->whenLoaded('coupon', fn () => $this->coupon ? ['id' => $this->coupon->id, 'code' => $this->coupon->code] : null),
            'allowed_transitions' => \App\Models\Membership::TRANSITIONS[$this->status] ?? [],
            $this->mergeWhen($admin, fn () => [
                'notes' => $this->notes,
                'provider_subscription_id' => $this->provider_subscription_id,
            ]),
            'events' => $this->whenLoaded('events', fn () => $this->events->map(fn ($e) => [
                'id' => $e->id,
                'type' => $e->type,
                'from_status' => $e->from_status,
                'to_status' => $e->to_status,
                'meta' => $e->meta,
                'user' => $e->relationLoaded('user') && $e->user ? ['id' => $e->user->id, 'name' => $e->user->name] : null,
                'created_at' => $e->created_at?->toIso8601String(),
            ])->values()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
