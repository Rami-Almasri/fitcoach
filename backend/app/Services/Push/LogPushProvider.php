<?php

namespace App\Services\Push;

use App\Contracts\PushProvider;
use App\Models\PushSubscription;
use Illuminate\Support\Facades\Log;

/** Default provider: never sends anything, only logs what would have been delivered. */
class LogPushProvider implements PushProvider
{
    public function send(PushSubscription $subscription, array $payload): string
    {
        Log::info('[push:log] notification not sent (log driver)', [
            'subscription_id' => $subscription->id,
            'user_id' => $subscription->user_id,
            'type' => $subscription->type,
            'title' => $payload['title'] ?? null,
            'event' => $payload['data']['event'] ?? null,
        ]);

        return self::RESULT_SKIPPED;
    }

    public function isConfigured(): bool
    {
        return false;
    }

    public function supports(string $type): bool
    {
        return true;
    }
}
