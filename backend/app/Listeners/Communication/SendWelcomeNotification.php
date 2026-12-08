<?php

namespace App\Listeners\Communication;

use App\Models\User;
use App\Services\Notifications\NotificationService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Contracts\Queue\ShouldQueue;

/** Sends the `user.welcome` template (in-app + mail per templates/preferences) when an account is registered. */
class SendWelcomeNotification implements ShouldQueue
{
    public bool $afterCommit = true;

    public function __construct(private NotificationService $notifications)
    {
    }

    public function handle(Registered $event): void
    {
        $user = $event->user;
        if (! $user instanceof User) {
            return;
        }

        $this->notifications->notify($user, 'user.welcome', [
            'name' => $user->first_name ?: $user->name,
            'login_url' => rtrim((string) config('app.frontend_url', config('app.url')), '/').'/login',
        ]);
    }
}
