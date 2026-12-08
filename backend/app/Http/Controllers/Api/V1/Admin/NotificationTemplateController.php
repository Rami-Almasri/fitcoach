<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Communication\NotificationTemplateRequest;
use App\Http\Resources\Communication\NotificationTemplateResource;
use App\Models\NotificationTemplate;
use App\Services\Notifications\NotificationService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Admin → Notification templates. Gyms see platform defaults + their overrides.
 * Gym admins edit only their overrides ("customize" copies a platform default into an override,
 * "reset" deletes the override). Platform defaults are editable by super admins only.
 */
class NotificationTemplateController extends ApiController
{
    public function __construct(private NotificationService $notifications)
    {
    }

    /** GET /admin/notification-templates?filter[event]=&filter[channel]=&filter[scope]=platform|gym&search= */
    public function index(Request $request): JsonResponse
    {
        $list = ListQuery::for(NotificationTemplate::query(), $request)
            ->search(['event'])
            ->filters([
                'event' => 'exact',
                'channel' => 'exact',
                'is_active' => 'bool',
                'scope' => fn ($q, $v) => $v === 'platform' ? $q->whereNull('gym_id') : ($v === 'gym' ? $q->whereNotNull('gym_id') : null),
            ])
            ->sorts(['event' => 'event', 'channel', 'updated_at'], 'event');

        $page = $list->paginate();
        $overrides = tenant()->id()
            ? NotificationTemplate::withoutGymScope()->where('gym_id', tenant()->id())->get(['event', 'channel'])
                ->map(fn ($t) => $t->event.'|'.$t->channel)->flip()
            : collect();
        $page->getCollection()->each(fn ($t) => $t->setAttribute('has_override', $t->gym_id === null && $overrides->has($t->event.'|'.$t->channel)));

        return $this->paginated($page, NotificationTemplateResource::class);
    }

    /** GET /admin/notification-templates/events — technical catalogue (event → description, variables, channels). */
    public function events(): JsonResponse
    {
        $globals = config('fitcoach_notification_events.global_variables', []);
        $events = collect($this->notifications->events())->map(fn ($def, $key) => [
            'event' => $key,
            'description' => $def['description'] ?? $key,
            'variables' => array_keys(array_merge($globals, $def['variables'] ?? [])),
            'channels' => $def['channels'] ?? NotificationTemplate::CHANNELS,
            'configurable' => (bool) ($def['configurable'] ?? true),
        ])->values();

        return $this->success($events);
    }

    public function show(int $notificationTemplateId): JsonResponse
    {
        $notificationTemplate = NotificationTemplate::query()->findOrFail($notificationTemplateId);
        return $this->success(new NotificationTemplateResource($notificationTemplate));
    }

    /** POST — creates a gym template (or a platform default when a super admin works in platform mode). */
    public function store(NotificationTemplateRequest $request): JsonResponse
    {
        $gymId = tenant()->id();
        $request->validate(['channel' => [Rule::unique('notification_templates', 'channel')
            ->where('event', $request->input('event'))
            ->where(fn ($q) => $gymId ? $q->where('gym_id', $gymId) : $q->whereNull('gym_id'))]]);

        $template = new NotificationTemplate([
            'event' => $request->input('event'),
            'channel' => $request->input('channel'),
            'action_url' => $request->input('action_url'),
            'is_active' => $request->boolean('is_active', true),
            'variables' => $this->notifications->allowedVariables($request->input('event')),
        ]);
        if (! $gymId) {
            $template->gym_id = null;
        }
        $this->fillTranslatable($template, $request);
        $template->save();

        return $this->created(new NotificationTemplateResource($template));
    }

    public function update(NotificationTemplateRequest $request, int $notificationTemplateId): JsonResponse
    {
        $notificationTemplate = NotificationTemplate::query()->findOrFail($notificationTemplateId);
        abort_unless($notificationTemplate->isEditableBy($request->user()), 403);

        if ($request->has('action_url')) {
            $notificationTemplate->action_url = $request->input('action_url');
        }
        if ($request->has('is_active')) {
            $notificationTemplate->is_active = $request->boolean('is_active');
        }
        $notificationTemplate->variables = $this->notifications->allowedVariables($notificationTemplate->event);
        $this->fillTranslatable($notificationTemplate, $request);
        $notificationTemplate->save();

        return $this->success(new NotificationTemplateResource($notificationTemplate), __('api.updated'));
    }

    public function destroy(Request $request, int $notificationTemplateId): JsonResponse
    {
        $notificationTemplate = NotificationTemplate::query()->findOrFail($notificationTemplateId);
        abort_unless($notificationTemplate->isEditableBy($request->user()), 403);
        $notificationTemplate->delete();

        return $this->noContent();
    }

    /** POST /{id}/customize — copy a platform default into a gym override (idempotent). */
    public function customize(Request $request, int $notificationTemplateId): JsonResponse
    {
        $notificationTemplate = NotificationTemplate::query()->findOrFail($notificationTemplateId);
        $gymId = tenant()->id();
        abort_unless($gymId, 422, 'Select a gym to customize templates.');
        if ($notificationTemplate->gym_id !== null) {
            return $this->success(new NotificationTemplateResource($notificationTemplate));
        }

        $existing = NotificationTemplate::withoutGymScope()->where('gym_id', $gymId)
            ->where('event', $notificationTemplate->event)->where('channel', $notificationTemplate->channel)->first();
        if ($existing) {
            return $this->success(new NotificationTemplateResource($existing));
        }

        $copy = $notificationTemplate->replicate(['gym_id']);
        $copy->gym_id = $gymId;
        $copy->save();

        return $this->created(new NotificationTemplateResource($copy));
    }

    /** POST /{id}/reset — delete the gym override; returns the platform default now in effect (or null). */
    public function reset(Request $request, int $notificationTemplateId): JsonResponse
    {
        $notificationTemplate = NotificationTemplate::query()->findOrFail($notificationTemplateId);
        $gymId = tenant()->id();
        abort_unless($gymId, 422, 'Select a gym to reset templates.');

        NotificationTemplate::withoutGymScope()->where('gym_id', $gymId)
            ->where('event', $notificationTemplate->event)->where('channel', $notificationTemplate->channel)->delete();

        $default = NotificationTemplate::withoutGymScope()->whereNull('gym_id')
            ->where('event', $notificationTemplate->event)->where('channel', $notificationTemplate->channel)->first();

        return $this->success($default ? new NotificationTemplateResource($default) : null, __('api.updated'));
    }

    /** GET /{id}/preview?locale=ar — render a stored template with sample data. */
    public function preview(Request $request, int $notificationTemplateId): JsonResponse
    {
        $notificationTemplate = NotificationTemplate::query()->findOrFail($notificationTemplateId);
        $locale = $this->locale($request);

        return $this->success($this->render(
            $notificationTemplate->event,
            $notificationTemplate->getTranslation('title', $locale),
            $notificationTemplate->getTranslation('body', $locale),
            $notificationTemplate->action_url,
            $locale
        ));
    }

    /** POST /preview {event, title, body, action_url?, locale?} — render unsaved content (placeholders validated). */
    public function previewDraft(NotificationTemplateRequest $request): JsonResponse
    {
        $locale = $this->locale($request);
        $pick = fn ($v) => is_array($v) ? ($v[$locale] ?? reset($v) ?: '') : (string) $v;

        return $this->success($this->render(
            $request->input('event'),
            $pick($request->input('title')),
            $pick($request->input('body')),
            $request->input('action_url'),
            $locale
        ));
    }

    private function render(string $event, ?string $title, ?string $body, ?string $actionUrl, string $locale): array
    {
        $sample = $this->notifications->sampleVariables($event);

        return [
            'event' => $event,
            'locale' => $locale,
            'title' => NotificationService::render($title, $sample, false),
            'body' => NotificationService::render($body, $sample, false),
            'action_url' => $actionUrl ? NotificationService::render($actionUrl, $sample, false) : null,
            'sample_variables' => $sample,
        ];
    }

    private function locale(Request $request): string
    {
        $locale = (string) $request->input('locale', app()->getLocale());

        return preg_match('/^[a-z]{2}$/', $locale) ? $locale : app()->getLocale();
    }

    private function fillTranslatable(NotificationTemplate $template, Request $request): void
    {
        foreach (['title', 'body'] as $field) {
            if (! $request->has($field)) {
                continue;
            }
            $value = $request->input($field);
            if (is_array($value)) {
                $merged = array_merge($template->exists ? $template->getTranslations($field) : [], array_filter($value, fn ($v) => $v !== null && $v !== ''));
                $template->setTranslations($field, $merged);
            } else {
                $template->setTranslation($field, app()->getLocale(), (string) $value);
            }
        }
    }
}
