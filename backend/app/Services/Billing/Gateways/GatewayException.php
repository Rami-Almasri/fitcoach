<?php

namespace App\Services\Billing\Gateways;

use RuntimeException;

/** Provider API failure (network / 4xx / 5xx). Message is safe to show to staff. */
class GatewayException extends RuntimeException
{
}
