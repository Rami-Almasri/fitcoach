<?php

namespace App\Services\Settings;

use App\Models\Setting;
use App\Support\Tenancy\TenantContext;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;

/**
 * Typed, cached settings: definitions in config/fitcoach_settings.php,
 * values in `settings` (platform row gym_id NULL, overridden per gym).
 */
class SettingsService
{
    public function __construct(private TenantContext $tenant)
    {
    }

    public function definitions(): array
    {
        return config('fitcoach_settings', []);
    }

    public function get(string $key, mixed $default = null, ?int $gymId = null): mixed
    {
        $gymId ??= $this->tenant->id();
        $values = $this->resolved($gymId);

        if (array_key_exists($key, $values)) {
            return $values[$key];
        }

        return $default ?? ($this->definitions()[$key]['default'] ?? null);
    }

    /** All resolved values for a gym (definition default → platform → gym). */
    public function resolved(?int $gymId = null): array
    {
        return Cache::remember($this->cacheKey($gymId), 3600, function () use ($gymId) {
            $values = [];
            foreach ($this->definitions() as $key => $def) {
                $values[$key] = $def['default'] ?? null;
            }
            $rows = Setting::query()
                ->whereNull('gym_id')
                ->when($gymId, fn ($q) => $q->orWhere('gym_id', $gymId))
                ->orderByRaw('gym_id IS NULL DESC')
                ->get();
            foreach ($rows as $row) {
                $values[$row->key] = $this->cast($row->value, $row->type);
            }

            return $values;
        });
    }

    public function group(string $group, ?int $gymId = null): array
    {
        $values = $this->resolved($gymId ?? $this->tenant->id());

        return collect($this->definitions())
            ->filter(fn ($def) => $def['group'] === $group)
            ->map(fn ($def, $key) => $values[$key] ?? null)
            ->all();
    }

    /** @param array<string,mixed> $values */
    public function setMany(array $values, ?int $gymId): void
    {
        $definitions = $this->definitions();
        $errors = [];
        foreach ($values as $key => $value) {
            if (! isset($definitions[$key])) {
                $errors[$key] = ['Unknown setting.'];
                continue;
            }
            $validator = validator(['value' => $value], ['value' => $this->rulesFor($definitions[$key])]);
            if ($validator->fails()) {
                $errors[$key] = $validator->errors()->get('value');
            }
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        foreach ($values as $key => $value) {
            $def = $definitions[$key];
            Setting::updateOrCreate(
                ['gym_id' => $gymId, 'key' => $key],
                ['group' => $def['group'], 'type' => $def['type'], 'value' => $this->serialize($value, $def['type'])]
            );
        }

        $this->flush($gymId);
    }

    public function set(string $key, mixed $value, ?int $gymId = null): void
    {
        $this->setMany([$key => $value], $gymId);
    }

    public function rulesFor(array $def): array
    {
        $base = match ($def['type']) {
            'integer' => ['nullable', 'integer'],
            'float' => ['nullable', 'numeric'],
            'boolean' => ['boolean'],
            'json' => ['nullable', 'array'],
            'select' => ['nullable', 'in:'.implode(',', $def['options'] ?? [])],
            'text' => ['nullable', 'string', 'max:20000'],
            default => ['nullable', 'string', 'max:2000'],
        };

        return array_merge($base, $def['rules'] ?? []);
    }

    public function flush(?int $gymId = null): void
    {
        Cache::forget($this->cacheKey($gymId));
        if ($gymId === null) {
            // Platform change affects every gym: bump the version.
            Cache::forever('settings:version', (int) Cache::get('settings:version', 0) + 1);
        }
    }

    private function cacheKey(?int $gymId): string
    {
        return 'settings:v'.Cache::get('settings:version', 0).':'.($gymId ?? 'platform');
    }

    private function cast(?string $value, string $type): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($type) {
            'integer' => (int) $value,
            'float' => (float) $value,
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
            'json' => json_decode($value, true),
            default => $value,
        };
    }

    private function serialize(mixed $value, string $type): ?string
    {
        if ($value === null) {
            return null;
        }

        return match ($type) {
            'boolean' => $value ? '1' : '0',
            'json' => json_encode($value),
            default => (string) $value,
        };
    }
}
