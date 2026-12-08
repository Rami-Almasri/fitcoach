<?php

namespace App\Contracts;

use App\Models\PushSubscription;

/**
 * Delivers a push payload to one device subscription.
 * Implementations: LogPushProvider (default, logs only), FcmPushProvider (skeleton, needs credentials).
 * Bound in CommunicationServiceProvider from config('fitcoach_push.driver').
 */
interface PushProvider
{
    public const RESULT_SENT = 'sent';

    public const RESULT_FAILED = 'failed';

    /** The subscription is no longer valid (unregistered token / 404 / 410) and should be deleted. */
    public const RESULT_GONE = 'gone';

    public const RESULT_SKIPPED = 'skipped';

    /**
     * @param  array{title:string, body:string, action_url:?string, data:array}  $payload
     * @return string one of the RESULT_* constants
     */
    public function send(PushSubscription $subscription, array $payload): string;

    /** Whether credentials are present and the provider can actually deliver. */
    public function isConfigured(): bool;

    /** Subscription types this provider can deliver to (webpush|fcm|apns). */
    public function supports(string $type): bool;
}
