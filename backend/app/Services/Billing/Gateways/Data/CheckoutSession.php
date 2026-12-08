<?php

namespace App\Services\Billing\Gateways\Data;

/** Result of PaymentGateway::createCheckout(). */
final class CheckoutSession
{
    public function __construct(
        public readonly string $provider,
        public readonly string $type,            // redirect | instructions
        public readonly ?string $id = null,      // provider checkout/session id
        public readonly ?string $url = null,     // redirect URL (hosted checkout)
        public readonly ?string $instructions = null,
        public readonly array $meta = [],
    ) {
    }

    public function toArray(): array
    {
        return [
            'provider' => $this->provider,
            'type' => $this->type,
            'id' => $this->id,
            'url' => $this->url,
            'instructions' => $this->instructions,
        ];
    }
}
