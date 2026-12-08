<?php

namespace App\Http\Resources\Billing;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Payment */
class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $admin = $request->is('api/v1/admin/*');

        return [
            'id' => $this->id,
            'amount' => (float) $this->amount,
            'refunded_amount' => (float) $this->refunded_amount,
            'refundable' => $this->refundable(),
            'currency' => $this->currency,
            'status' => $this->status,
            'provider' => $this->provider,
            'method' => $this->method,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'failure_reason' => $this->failure_reason,
            'invoice' => $this->whenLoaded('invoice', fn () => $this->invoice ? ['id' => $this->invoice->id, 'number' => $this->invoice->number, 'status' => $this->invoice->status] : null),
            'invoice_id' => $this->invoice_id,
            'player' => $this->whenLoaded('player', fn () => PlayerSummary::make($this->player)),
            'payable' => $this->payable_type ? ['type' => $this->payable_type, 'id' => $this->payable_id] : null,
            $this->mergeWhen($admin, fn () => [
                'provider_payment_id' => $this->provider_payment_id,
                'meta' => $this->meta,
                'recorded_by' => $this->whenLoaded('recorder', fn () => $this->recorder ? ['id' => $this->recorder->id, 'name' => $this->recorder->name] : null),
            ]),
            'refunds' => $this->whenLoaded('refunds', fn () => $this->refunds->map(fn ($r) => [
                'id' => $r->id,
                'amount' => (float) $r->amount,
                'reason' => $r->reason,
                'status' => $r->status,
                'created_at' => $r->created_at?->toIso8601String(),
            ])->values()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
