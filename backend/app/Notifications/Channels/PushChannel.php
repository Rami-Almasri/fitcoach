<?php

namespace App\Notifications\Channels;

use App\Contracts\PushProvider;
use App\Models\PushSubscription;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;

/**
 * Notification channel for 'push' templates. Delegates delivery to the bound PushProvider
 * for every device the user registered. Invalid subscriptions (RESULT_GONE) are removed.
 */
class PushChannel
{
    public function __construct(private PushProvider $provider)
    {
    }

    public function send(object $notifiable, Notification $notification): void
    {
        if (! method_exists($notification, 'toPush') || ! isset($notifiable->id)) {
            return;
        }
        $subscriptions = PushSubscription::query()->where('user_id', $notifiable->id)->get();
        if ($subscriptions->isEmpty()) {
            return;
        }
        $payload = $notification->toPush($notifiable);

        foreach ($subscriptions as $subscription) {
            if (! $this->provider->supports($subscription->type)) {
                continue;
            }
            try {
                $result = $this->provider->send($subscription, $payload);
            } catch (\Throwable $e) {
                Log::warning('[push] delivery error', ['subscription_id' => $subscription->id, 'error' => $e->getMessage()]);
                continue;
            }
            if ($result === PushProvider::RESULT_GONE) {
                $subscription->delete();
            } elseif ($result === PushProvider::RESULT_SENT) {
                $subscription->forceFill(['last_used_at' => now()])->saveQuietly();
            }
        }
    }
}
