<?php

namespace App\Notifications;

use App\Notifications\Channels\PushChannel;
use App\Services\Notifications\MailBranding;
use App\Services\Notifications\NotificationService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;

/**
 * Renders DB templates per channel.
 * - in_app (database channel) is delivered synchronously so the notification center is instant;
 * - mail and push are queued so they never block requests.
 */
class TemplatedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /** @var array<string, array{title: array, body: array, action_url: ?string}> */
    private array $templates;

    public function __construct(
        private string $event,
        Collection $templates,
        private array $variables,
        private array $meta = [],
        private ?int $gymId = null,
    ) {
        // Serialize only plain data (templates are re-rendered in the worker in the user's locale).
        $this->templates = $templates->map(fn ($t) => [
            'title' => $t->getTranslations('title'),
            'body' => $t->getTranslations('body'),
            'action_url' => $t->action_url,
        ])->all();
    }

    public function via(object $notifiable): array
    {
        return collect(array_keys($this->templates))
            ->map(fn ($c) => match ($c) {
                'in_app' => 'database',
                'mail' => 'mail',
                'push' => PushChannel::class,
                default => null, // sms handled by integration drivers when configured
            })->filter()->values()->all();
    }

    /** In-app notifications are written immediately; other channels go through the queue. */
    public function viaConnections(): array
    {
        return ['database' => 'sync'];
    }

    public function event(): string
    {
        return $this->event;
    }

    public function toArray(object $notifiable): array
    {
        return array_merge($this->rendered('in_app', $notifiable), ['event' => $this->event, 'meta' => $this->meta]);
    }

    public function toMail(object $notifiable): MailMessage
    {
        $r = $this->rendered('mail', $notifiable);
        $branding = MailBranding::for($this->gymId ?? ($notifiable->gym_id ?? null), $this->recipientLocale($notifiable));

        return MailBranding::message($branding, $r['title'], $r['body'], $r['action_url'] ? MailBranding::absoluteUrl($r['action_url']) : null, $r['title']);
    }

    /** @return array{title:string, body:string, action_url:?string, data:array} */
    public function toPush(object $notifiable): array
    {
        $r = $this->rendered('push', $notifiable);

        return $r + ['data' => ['event' => $this->event, 'meta' => $this->meta]];
    }

    public function databaseType(object $notifiable): string
    {
        return $this->event;
    }

    private function recipientLocale(object $notifiable): string
    {
        return $notifiable->locale ?? config('app.locale');
    }

    private function rendered(string $channel, object $notifiable): array
    {
        $t = $this->templates[$channel] ?? reset($this->templates);
        $locale = $this->recipientLocale($notifiable);
        $pick = fn (array $tr) => $tr[$locale] ?? $tr[config('app.fallback_locale')] ?? (reset($tr) ?: '');

        return [
            'title' => NotificationService::render($pick($t['title']), $this->variables, false),
            'body' => NotificationService::render($pick($t['body']), $this->variables, false),
            'action_url' => $t['action_url'] ? NotificationService::render($t['action_url'], $this->variables, false) : null,
        ];
    }
}
