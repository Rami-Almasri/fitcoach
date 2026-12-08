<?php

namespace App\Http\Requests\Communication;

use App\Models\NotificationTemplate;
use App\Services\Notifications\NotificationService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Create (POST) or update (PUT) a template. title/body accept a string (current locale) or {en:..., ar:...}.
 * Every {{placeholder}} must be declared for the event in config/fitcoach_notification_events.php.
 * For updates the event comes from the route model (`notificationTemplate`), so the event field is optional.
 */
class NotificationTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $events = array_keys(config('fitcoach_notification_events.events', []));

        $preview = $this->routeIs('notification-templates.preview-draft');

        return [
            'event' => [$creating ? 'required' : 'prohibited', 'string', Rule::in($events)],
            'channel' => [$creating && ! $preview ? 'required' : ($preview ? 'nullable' : 'prohibited'), 'string', Rule::in(NotificationTemplate::CHANNELS)],
            'locale' => ['nullable', 'string', 'size:2'],
            'title' => [$creating ? 'required' : 'sometimes', $this->translatableRule(200)],
            'body' => [$creating ? 'required' : 'sometimes', $this->translatableRule(5000)],
            'action_url' => ['nullable', 'string', 'max:255', 'regex:#^(/|https?://)#'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }
            $event = $this->templateEvent();
            if (! $event) {
                return;
            }
            $service = app(NotificationService::class);
            $allowed = $service->allowedVariables($event);
            if ($this->isMethod('post') && $this->input('channel') && ! in_array($this->input('channel'), $service->events()[$event]['channels'] ?? NotificationTemplate::CHANNELS, true)) {
                $v->errors()->add('channel', __('validation.in', ['attribute' => 'channel']));
            }
            foreach (['title', 'body', 'action_url'] as $field) {
                $value = $this->input($field);
                $texts = is_array($value) ? array_values($value) : [$value];
                $unknown = collect($texts)->flatMap(fn ($t) => NotificationService::placeholders(is_string($t) ? $t : ''))
                    ->unique()->diff($allowed)->values();
                if ($unknown->isNotEmpty()) {
                    $v->errors()->add($field, 'Unknown placeholder(s): '.$unknown->map(fn ($p) => '{{'.$p.'}}')->implode(', ')
                        .'. Allowed: '.implode(', ', $allowed));
                }
            }
        });
    }

    public function templateEvent(): ?string
    {
        $model = $this->route('notificationTemplate') ? NotificationTemplate::query()->find($this->route('notificationTemplate')) : null;

        return $model instanceof NotificationTemplate ? $model->event : $this->input('event');
    }

    private function translatableRule(int $max): \Closure
    {
        return function (string $attribute, mixed $value, \Closure $fail) use ($max) {
            if (is_string($value)) {
                if (trim($value) === '' || mb_strlen($value) > $max) {
                    $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $max]));
                }

                return;
            }
            if (! is_array($value) || $value === []) {
                $fail(__('validation.required', ['attribute' => $attribute]));

                return;
            }
            $hasText = false;
            foreach ($value as $locale => $text) {
                if (! is_string($locale) || ! preg_match('/^[a-z]{2}$/', $locale) || ($text !== null && ! is_string($text)) || mb_strlen((string) $text) > $max) {
                    $fail(__('validation.string', ['attribute' => $attribute]));

                    return;
                }
                $hasText = $hasText || trim((string) $text) !== '';
            }
            if (! $hasText) {
                $fail(__('validation.required', ['attribute' => $attribute]));
            }
        };
    }
}
