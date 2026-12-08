<?php

namespace App\Services\Billing\Gateways\Data;

final class RefundResult
{
    public function __construct(
        public readonly string $status,                 // succeeded | pending | failed
        public readonly ?string $providerRefundId = null,
        public readonly ?string $error = null,
    ) {
    }
}
