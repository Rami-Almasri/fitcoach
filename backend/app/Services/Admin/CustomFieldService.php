<?php

namespace App\Services\Admin;

use App\Models\CustomField;
use App\Models\CustomFieldValue;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Validates, persists and reads custom field values for an entity (player, coach, ...).
 * Field definitions are shared-library rows (platform gym_id NULL + gym rows); a gym row
 * with the same key overrides the platform one.
 *
 *   $values = $service->validate('player', $request->input('custom_fields', []));
 *   $service->save($player, $values);
 *   $service->valuesFor($player); // ['favorite_time' => 'morning', ...]
 */
class CustomFieldService
{
    /** @return Collection<string, CustomField> active fields keyed by key, ordered */
    public function fields(string $entityType, ?int $gymId = null, bool $activeOnly = true): Collection
    {
        $gymId ??= tenant()->id();

        return CustomField::withoutGymScope()
            ->where('entity_type', $entityType)
            ->where(fn ($q) => $q->whereNull('gym_id')->when($gymId, fn ($q) => $q->orWhere('gym_id', $gymId)))
            ->when($activeOnly, fn ($q) => $q->where('is_active', true))
            ->orderByRaw('gym_id IS NULL DESC') // gym rows last → override platform rows with same key
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->keyBy('key')
            ->sortBy(fn (CustomField $f) => [$f->sort_order, $f->id]);
    }

    /**
     * Validate values against the field definitions and return normalized values.
     * $partial = true (updates): required fields are only enforced when present.
     *
     * @throws ValidationException errors keyed `custom_fields.<key>`
     */
    public function validate(string $entityType, mixed $values, bool $partial = false, ?int $gymId = null): array
    {
        if ($values === null) {
            $values = [];
        }
        if (! is_array($values) || (array_is_list($values) && $values !== [])) {
            throw ValidationException::withMessages(['custom_fields' => [__('validation.array', ['attribute' => 'custom fields'])]]);
        }

        $fields = $this->fields($entityType, $gymId);
        $errors = [];
        $clean = [];

        foreach ($values as $key => $value) {
            if (! $fields->has($key)) {
                $errors["custom_fields.{$key}"] = [__('admin.unknown_custom_field')];
            }
        }

        foreach ($fields as $key => $field) {
            $present = array_key_exists($key, $values);
            $value = $values[$key] ?? null;
            $empty = $value === null || $value === '' || $value === [];

            if ($empty) {
                if ($field->is_required && ($present || ! $partial)) {
                    $errors["custom_fields.{$key}"] = [__('validation.required', ['attribute' => $this->label($field)])];
                } elseif ($present) {
                    $clean[$key] = null;
                }
                continue;
            }

            $error = $this->validateValue($field, $value);
            if ($error) {
                $errors["custom_fields.{$key}"] = [$error];
                continue;
            }
            $clean[$key] = $this->normalizeValue($field, $value);
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        return $clean;
    }

    /** Persist (already validated) values. Null removes the stored value. */
    public function save(Model $entity, array $values): void
    {
        if ($values === []) {
            return;
        }
        $fields = $this->fields($entity->getMorphClass(), $entity->getAttribute('gym_id'));

        foreach ($values as $key => $value) {
            $field = $fields->get($key);
            if (! $field) {
                continue;
            }
            $attributes = ['custom_field_id' => $field->id, 'entity_type' => $entity->getMorphClass(), 'entity_id' => $entity->getKey()];
            if ($value === null) {
                CustomFieldValue::where($attributes)->delete();
                continue;
            }
            CustomFieldValue::updateOrCreate($attributes, ['value' => $this->serialize($field, $value)]);
        }
    }

    /** @return array<string, mixed> typed values for every active field (null when unset) */
    public function valuesFor(Model $entity, bool $playerVisibleOnly = false): array
    {
        $fields = $this->fields($entity->getMorphClass(), $entity->getAttribute('gym_id'));
        if ($playerVisibleOnly) {
            $fields = $fields->filter(fn (CustomField $f) => $f->visible_to_player);
        }
        if ($fields->isEmpty()) {
            return [];
        }

        $stored = CustomFieldValue::query()
            ->where('entity_type', $entity->getMorphClass())
            ->where('entity_id', $entity->getKey())
            ->whereIn('custom_field_id', $fields->pluck('id'))
            ->pluck('value', 'custom_field_id');

        return $fields->mapWithKeys(fn (CustomField $f) => [
            $f->key => $stored->has($f->id) ? $this->cast($f, $stored[$f->id]) : null,
        ])->all();
    }

    /** Field definitions in API shape (for forms). */
    public function definitionsFor(string $entityType, ?int $gymId = null): array
    {
        return $this->fields($entityType, $gymId)->values()->map(fn (CustomField $f) => [
            'key' => $f->key,
            'label' => $f->label,
            'type' => $f->type,
            'options' => $this->options($f)->map(fn ($o) => ['value' => $o['value'], 'label' => $this->optionLabel($o)])->values()->all(),
            'help_text' => $f->help_text,
            'is_required' => $f->is_required,
            'visible_to_player' => $f->visible_to_player,
        ])->all();
    }

    /** Remove all stored values for an entity (e.g. on force delete). */
    public function purge(Model $entity): void
    {
        CustomFieldValue::where('entity_type', $entity->getMorphClass())->where('entity_id', $entity->getKey())->delete();
    }

    /** @param EloquentCollection<int, CustomField>|array $options */
    public static function normalizeOptions(mixed $options): array
    {
        return collect($options ?? [])->map(function ($option) {
            if (is_array($option)) {
                $value = (string) ($option['value'] ?? '');
                $label = $option['label'] ?? $value;

                return ['value' => $value, 'label' => is_array($label) ? $label : [app()->getLocale() => (string) $label]];
            }

            return ['value' => (string) $option, 'label' => [app()->getLocale() => (string) $option]];
        })->filter(fn ($o) => $o['value'] !== '')->unique('value')->values()->all();
    }

    private function validateValue(CustomField $field, mixed $value): ?string
    {
        $label = $this->label($field);
        $optionValues = $this->options($field)->pluck('value')->map(fn ($v) => (string) $v)->all();

        return match ($field->type) {
            'text' => is_scalar($value) && mb_strlen((string) $value) <= 255 ? null : __('validation.max.string', ['attribute' => $label, 'max' => 255]),
            'textarea' => is_scalar($value) && mb_strlen((string) $value) <= 5000 ? null : __('validation.max.string', ['attribute' => $label, 'max' => 5000]),
            'number' => is_numeric($value) ? null : __('validation.numeric', ['attribute' => $label]),
            'boolean' => in_array($value, [true, false, 0, 1, '0', '1', 'true', 'false'], true) ? null : __('validation.boolean', ['attribute' => $label]),
            'date' => is_string($value) && ($d = \DateTime::createFromFormat('!Y-m-d', $value)) && $d->format('Y-m-d') === $value
                ? null : __('validation.date_format', ['attribute' => $label, 'format' => 'Y-m-d']),
            'select' => is_scalar($value) && in_array((string) $value, $optionValues, true) ? null : __('admin.invalid_option'),
            'multiselect' => is_array($value) && collect($value)->every(fn ($v) => is_scalar($v) && in_array((string) $v, $optionValues, true))
                ? null : __('admin.invalid_option'),
            default => null,
        };
    }

    private function normalizeValue(CustomField $field, mixed $value): mixed
    {
        return match ($field->type) {
            'number' => $value + 0,
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
            'multiselect' => array_values(array_unique(array_map('strval', $value))),
            default => (string) $value,
        };
    }

    private function serialize(CustomField $field, mixed $value): string
    {
        return match ($field->type) {
            'multiselect' => json_encode(array_values((array) $value)),
            'boolean' => $value ? '1' : '0',
            default => (string) $value,
        };
    }

    private function cast(CustomField $field, ?string $value): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($field->type) {
            'number' => $value + 0,
            'boolean' => $value === '1',
            'multiselect' => json_decode($value, true) ?: [],
            default => $value,
        };
    }

    private function options(CustomField $field): Collection
    {
        return collect(self::normalizeOptions($field->options));
    }

    private function optionLabel(array $option): string
    {
        $label = $option['label'] ?? $option['value'];
        if (! is_array($label)) {
            return (string) $label;
        }

        return $label[app()->getLocale()] ?? $label[config('app.fallback_locale', 'en')] ?? (reset($label) ?: $option['value']);
    }

    private function label(CustomField $field): string
    {
        return (string) ($field->label ?: $field->key);
    }
}
