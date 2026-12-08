<?php

namespace App\Services\Billing\Gateways\Data;

/** Provider-agnostic, verified webhook event. */
final class WebhookEvent
{
    public function __construct(
        public readonly string $provider,
        public readonly string $id,
        public readonly string $type,
        public readonly array $object,     // the event's data object
        public readonly array $raw,        // full payload
        public readonly ?int $gymId = null,
    ) {
    }
}
