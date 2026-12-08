<?php

namespace App\Services\Notifications;

use App\Models\Gym;
use App\Models\NotificationPreference;
use App\Models\NotificationTemplate;
use App\Models\User;
use App\Notifications\TemplatedNotification;
use App\Support\Tenancy\TenantContext;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Single entry point for user-facing notifications. Text always comes from
 * `notification_templates` (gym override → platform default), never from code.
 *
 *   app(NotificationService::class)->notify($user, 'pr.created', ['player_name' => ..., 'exercise_name' => ...]);
 *
 * Delivery rules per recipient and channel:
 *   1. an active template exists for (event, channel) — gym override wins over platform default;
 *   2. the channel is enabled for the gym (mail: notifications.email_enabled, push: notifications.push_enabled);
 *   3. the user has not opted out in `notification_preferences` (unless the event is not configurable).
 * Global variables (recipient_name, gym_name, app_name) are injected automatically.
 */
class NotificationService
{
    /** @var array<string, Collection> per-call template cache keyed by "event|gymId" */
    private array $templateCache = [];

    public function __construct(private TenantContext $tenant)
    {
    }

    /** @param User|iterable<User> $users */
    public function notify(User|iterable $users, string $event, array $variables = [], array $meta = []): void
    {
        $users = $users instanceof User ? collect([$users]) : collect($users);
        $users = $users->filter(fn ($u) => $u instanceof User)->unique('id')->values();
        if ($users->isEmpty()) {
            return;
        }

        $this->templateCache = [];
        $optOuts = $this->isConfigurable($event)
            ? NotificationPreference::query()
                ->whereIn('user_id', $users->pluck('id'))
                ->where('event', $event)
                ->where('enabled', false)
                ->get(['user_id', 'channel'])
                ->groupBy('user_id')
                ->map(fn ($rows) => $rows->pluck('channel')->all())
            : collect();
        $gymNames = Gym::query()->whereIn('id', $users->pluck('gym_id')->filter()->unique())->pluck('name', 'id');

        foreach ($users as $user) {
            try {
                $gymId = $user->gym_id ?? $this->tenant->id();
                $templates = $this->templatesFor($event, $gymId);
                if ($templates->isEmpty()) {
                    continue;
                }
                $disabled = $optOuts->get($user->id, []);
                $channels = $templates->keys()
                    ->filter(fn ($c) => $this->channelEnabled($c, $gymId) && ! in_array($c, $disabled, true))
                    ->values()->all();
                if (empty($channels)) {
                    continue;
                }
                $vars = array_merge([
                    'recipient_name' => $user->name,
                    'gym_name' => $gymNames[$gymId] ?? '',
                    'app_name' => (string) settings()->get('general.app_name', config('app.name'), $gymId),
                ], $variables);

                // toBase(): Eloquent\Collection::only() filters by model keys, not by array (channel) keys.
                $user->notify(new TemplatedNotification($event, $templates->toBase()->only($channels), $vars, $meta, $gymId));
            } catch (\Throwable $e) {
                Log::warning('Notification failed', ['event' => $event, 'user_id' => $user->id, 'error' => $e->getMessage()]);
            }
        }
    }

    /**
     * Like notify(), but at most once per $key per recipient within $seconds (anti-spam, e.g. chat messages).
     *
     * @param  User|iterable<User>  $users
     */
    public function notifyThrottled(User|iterable $users, string $event, array $variables, array $meta, string $key, int $seconds = 300): void
    {
        $users = $users instanceof User ? collect([$users]) : collect($users);
        $allowed = $users->filter(fn (User $u) => Cache::add("notify-throttle:{$event}:{$key}:{$u->id}", 1, $seconds));
        if ($allowed->isNotEmpty()) {
            $this->notify($allowed, $event, $variables, $meta);
        }
    }

    /** @return Collection<string, NotificationTemplate> keyed by channel */
    public function templatesFor(string $event, ?int $gymId): Collection
    {
        return $this->templateCache[$event.'|'.$gymId] ??= NotificationTemplate::withoutGymScope()
            ->where('event', $event)
            ->where('is_active', true)
            ->where(fn ($q) => $q->whereNull('gym_id')->when($gymId, fn ($q) => $q->orWhere('gym_id', $gymId)))
            ->orderByRaw('gym_id IS NULL DESC') // gym rows last → override platform rows
            ->get()
            ->keyBy('channel');
    }

    /**
     * Replace {{variable}} placeholders; unknown variables become empty strings.
     * $escape = true HTML-escapes values (legacy default); in-app/push/mail rendering passes false
     * because the output is either JSON (rendered as text by clients) or escaped by Blade.
     */
    public static function render(?string $text, array $variables, bool $escape = true): string
    {
        return (string) preg_replace_callback('/\{\{\s*([a-z0-9_.]+)\s*\}\}/i', function ($m) use ($variables, $escape) {
            $value = (string) data_get($variables, $m[1], '');

            return $escape ? e($value) : $value;
        }, (string) $text);
    }

    /** @return array<int,string> placeholder names used in a text */
    public static function placeholders(?string $text): array
    {
        preg_match_all('/\{\{\s*([a-z0-9_.]+)\s*\}\}/i', (string) $text, $m);

        return array_values(array_unique($m[1] ?? []));
    }

    // ---- Events catalogue -------------------------------------------------------------------

    /** @return array<string, array{description:string, variables:array, channels:array, configurable?:bool}> */
    public function events(): array
    {
        return config('fitcoach_notification_events.events', []);
    }

    public function eventExists(string $event): bool
    {
        return array_key_exists($event, $this->events());
    }

    public function isConfigurable(string $event): bool
    {
        return (bool) ($this->events()[$event]['configurable'] ?? true);
    }

    /** Variable names allowed in templates of an event (event variables + global variables). */
    public function allowedVariables(string $event): array
    {
        return array_keys($this->sampleVariables($event));
    }

    /** Sample values for previews. */
    public function sampleVariables(string $event): array
    {
        return array_merge(
            config('fitcoach_notification_events.global_variables', []),
            $this->events()[$event]['variables'] ?? []
        );
    }

    /** Channels that are switched on for a gym (independent of templates and user preferences). */
    public function channelEnabled(string $channel, ?int $gymId): bool
    {
        return match ($channel) {
            'in_app' => true,
            'mail' => (bool) settings()->get('notifications.email_enabled', true, $gymId),
            'push' => (bool) settings()->get('notifications.push_enabled', false, $gymId),
            default => false, // sms requires an integration driver
        };
    }
}
