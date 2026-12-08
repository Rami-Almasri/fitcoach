<?php

namespace App\Services\Push;

use App\Contracts\PushProvider;
use App\Models\PushSubscription;
use Illuminate\Support\Facades\Log;

/**
 * Firebase Cloud Messaging (HTTP v1) provider — SKELETON.
 *
 * Requirements to make it deliver:
 *   FITCOACH_PUSH_DRIVER=fcm
 *   FCM_PROJECT_ID=<firebase project id>
 *   FCM_CREDENTIALS=<absolute path to the service-account JSON>
 *
 * Implementation outline (intentionally not faked):
 *   1. Obtain an OAuth2 access token for scope https://www.googleapis.com/auth/firebase.messaging from the
 *      service account (e.g. `google/auth` package: ServiceAccountCredentials::fetchAuthToken()), cache it ~50 min.
 *   2. POST https://fcm.googleapis.com/v1/projects/{project}/messages:send
 *      {"message":{"token":"<subscription->endpoint>","notification":{"title":..,"body":..},
 *                  "data":{"action_url":..,"event":..},"webpush":{"fcm_options":{"link":..}}}}
 *   3. HTTP 404 / error UNREGISTERED → return RESULT_GONE (subscription is deleted by PushChannel);
 *      2xx → RESULT_SENT; anything else → RESULT_FAILED (log).
 * Web Push (VAPID) subscriptions need a separate provider (e.g. minishlink/web-push).
 */
class FcmPushProvider implements PushProvider
{
    public function __construct(private ?string $projectId, private ?string $credentialsPath)
    {
    }

    public function isConfigured(): bool
    {
        return $this->projectId && $this->credentialsPath && is_readable($this->credentialsPath);
    }

    public function supports(string $type): bool
    {
        return in_array($type, ['fcm', 'webpush'], true);
    }

    public function send(PushSubscription $subscription, array $payload): string
    {
        if (! $this->isConfigured()) {
            Log::warning('[push:fcm] not configured (FCM_PROJECT_ID / FCM_CREDENTIALS); notification not sent', [
                'subscription_id' => $subscription->id,
                'title' => $payload['title'] ?? null,
            ]);

            return self::RESULT_SKIPPED;
        }

        // Delivery is not implemented on purpose — see the class docblock. We never pretend a push was sent.
        Log::error('[push:fcm] FcmPushProvider::send() is a skeleton; implement the HTTP v1 call before enabling', [
            'subscription_id' => $subscription->id,
        ]);

        return self::RESULT_FAILED;
    }
}
