<?php

namespace App\Services\Billing\Gateways;

use App\Contracts\PaymentGateway;
use InvalidArgumentException;

/**
 * Resolves payment drivers. Per gym the provider comes from setting `payments.provider`;
 * when the configured provider is unavailable (missing keys) we fall back to manual.
 */
class GatewayManager
{
    /** @var array<string, class-string<PaymentGateway>> */
    public const DRIVERS = [
        'manual' => ManualGateway::class,
        'stripe' => StripeGateway::class,
    ];

    public function driver(string $key): PaymentGateway
    {
        $class = self::DRIVERS[$key] ?? null;
        if (! $class) {
            throw new InvalidArgumentException("Unknown payment provider [{$key}].");
        }

        return app($class);
    }

    public function has(string $key): bool
    {
        return isset(self::DRIVERS[$key]);
    }

    public function forGym(?int $gymId = null): PaymentGateway
    {
        $key = (string) settings()->get('payments.provider', 'manual', $gymId);
        $driver = $this->has($key) ? $this->driver($key) : $this->driver('manual');

        return $driver->isAvailable() ? $driver : $this->driver('manual');
    }
}
