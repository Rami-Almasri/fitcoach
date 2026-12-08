<?php

namespace App\Services\Integrations;

use App\Contracts\Integrations\TestsConnection;
use App\Models\GymIntegration;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

/**
 * Catalogue (config/fitcoach_integrations.php) + per-gym configuration (gym_integrations).
 * Credentials are encrypted at rest and NEVER returned: present() exposes only {set, last4} per field.
 */
class IntegrationRegistry
{
    public function catalogue(): array
    {
        return config('fitcoach_integrations.catalogue', []);
    }

    public function definition(string $key): ?array
    {
        return $this->catalogue()[$key] ?? null;
    }

    public function find(string $key): ?GymIntegration
    {
        return GymIntegration::query()->where('key', $key)->first();
    }

    /** Enabled integration with credentials for the current gym (used by drivers / AI factory). */
    public function active(string $key, ?int $gymId = null): ?GymIntegration
    {
        $q = GymIntegration::withoutGymScope()->where('gym_id', $gymId ?? tenant()->id())->where('key', $key)->where('is_enabled', true);

        return $q->first();
    }

    /** Safe representation for the API (credentials masked). */
    public function present(string $key, ?GymIntegration $row): array
    {
        $def = $this->definition($key) ?? [];
        $creds = $row?->credentials ?? [];
        $masked = [];
        foreach ($def['credentials'] ?? [] as $field => $spec) {
            $value = isset($creds[$field]) ? (string) $creds[$field] : '';
            $masked[$field] = [
                'label' => $spec['label'] ?? $field,
                'required' => (bool) ($spec['required'] ?? false),
                'secret' => (bool) ($spec['secret'] ?? true),
                'set' => $value !== '',
                'last4' => $value !== '' && strlen($value) >= 8 ? substr($value, -4) : null,
            ];
        }
        $settingsDef = $def['settings'] ?? [];
        $settings = [];
        foreach ($settingsDef as $field => $spec) {
            $settings[$field] = $row?->settings[$field] ?? ($spec['default'] ?? null);
        }

        return [
            'key' => $key,
            'name' => $def['name'] ?? $key,
            'category' => $def['category'] ?? null,
            'description' => $def['description'] ?? null,
            'availability' => $def['status'] ?? 'planned',
            'driver_implemented' => ! empty($def['driver']) && class_exists($def['driver']),
            'notes' => $def['notes'] ?? null,
            'is_enabled' => (bool) ($row?->is_enabled ?? false),
            'status' => $row?->status ?? 'disabled',
            'has_credentials' => collect($masked)->contains(fn ($m) => $m['set']),
            'credentials' => $masked ?: (object) [],
            'credential_fields' => collect($def['credentials'] ?? [])->map(fn ($s, $f) => ['name' => $f, 'label' => $s['label'] ?? $f, 'required' => (bool) ($s['required'] ?? false), 'secret' => (bool) ($s['secret'] ?? true)])->values(),
            'settings' => $settings ?: (object) [],
            'settings_schema' => $settingsDef ?: (object) [],
            'last_tested_at' => $row?->last_tested_at?->toIso8601String(),
            'last_synced_at' => $row?->last_synced_at?->toIso8601String(),
            'last_error' => $row?->last_error,
        ];
    }

    /**
     * Update configuration. Credentials merge: non-empty values replace, null removes the field, omitted keeps.
     */
    public function configure(string $key, array $input): GymIntegration
    {
        $def = $this->definition($key) ?? throw ValidationException::withMessages(['key' => [__('cms.integration_unknown')]]);
        $row = $this->find($key) ?? new GymIntegration(['key' => $key, 'status' => 'disabled']);
        $errors = [];

        $creds = $row->credentials ?? [];
        foreach ((array) ($input['credentials'] ?? []) as $field => $value) {
            $spec = $def['credentials'][$field] ?? null;
            if (! $spec) {
                $errors["credentials.{$field}"][] = 'Unknown credential field.';
                continue;
            }
            if ($value === null || $value === '') {
                unset($creds[$field]);
                continue;
            }
            if (! is_string($value) && ! is_numeric($value)) {
                $errors["credentials.{$field}"][] = 'Must be a string.';
                continue;
            }
            $value = trim((string) $value);
            if (strlen($value) > 10000) {
                $errors["credentials.{$field}"][] = 'Too long.';
                continue;
            }
            if (! empty($spec['pattern']) && ! preg_match($spec['pattern'], $value)) {
                $errors["credentials.{$field}"][] = 'Invalid format.';
                continue;
            }
            $creds[$field] = $value;
        }

        $settings = $row->settings ?? [];
        foreach ((array) ($input['settings'] ?? []) as $field => $value) {
            $spec = $def['settings'][$field] ?? null;
            if (! $spec) {
                $errors["settings.{$field}"][] = 'Unknown setting.';
                continue;
            }
            $ok = match ($spec['type'] ?? 'string') {
                'integer' => $value === null || filter_var($value, FILTER_VALIDATE_INT) !== false,
                'boolean' => $value === null || is_bool($value) || in_array($value, [0, 1, '0', '1'], true),
                'select' => $value === null || in_array($value, $spec['options'] ?? [], true),
                default => $value === null || (is_string($value) && strlen($value) <= 500),
            };
            if (! $ok) {
                $errors["settings.{$field}"][] = 'Invalid value.';
                continue;
            }
            $settings[$field] = match ($spec['type'] ?? 'string') {
                'integer' => $value === null ? null : (int) $value,
                'boolean' => $value === null ? null : (bool) $value,
                default => $value,
            };
        }

        $enabled = array_key_exists('is_enabled', $input) ? (bool) $input['is_enabled'] : (bool) $row->is_enabled;
        if ($enabled) {
            foreach ($def['credentials'] ?? [] as $field => $spec) {
                if (! empty($spec['required']) && empty($creds[$field])) {
                    $errors["credentials.{$field}"][] = __('cms.integration_missing_credentials');
                }
            }
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        $row->credentials = $creds ?: null;
        $row->settings = $settings ?: null;
        $row->is_enabled = $enabled;
        $row->status = $enabled ? ($row->status === 'error' ? 'error' : 'connected') : 'disabled';
        $row->save();

        return $row;
    }

    /**
     * Test: format/presence check always; live check only when a driver implementing TestsConnection exists.
     *
     * @return array{ok: bool, live: bool, message: string, errors: array}
     */
    public function test(string $key): array
    {
        $def = $this->definition($key) ?? throw ValidationException::withMessages(['key' => [__('cms.integration_unknown')]]);
        $row = $this->find($key);
        $creds = $row?->credentials ?? [];
        $errors = [];
        foreach ($def['credentials'] ?? [] as $field => $spec) {
            $value = $creds[$field] ?? null;
            if (! empty($spec['required']) && empty($value)) {
                $errors[$field] = 'Missing.';
            } elseif ($value && ! empty($spec['pattern']) && ! preg_match($spec['pattern'], (string) $value)) {
                $errors[$field] = 'Invalid format.';
            }
        }

        $live = false;
        if ($errors) {
            $result = ['ok' => false, 'message' => 'Credentials are missing or invalid.'];
        } elseif (! empty($def['driver']) && class_exists($def['driver']) && is_subclass_of($def['driver'], TestsConnection::class)) {
            $live = true;
            try {
                $result = app($def['driver'], ['credentials' => $creds, 'settings' => $row?->settings ?? []])
                    ->testConnection($creds, $row?->settings ?? []);
            } catch (\Throwable $e) {
                Log::warning('Integration test failed', ['key' => $key, 'error' => $e->getMessage()]);
                $result = ['ok' => false, 'message' => 'Connection test failed.'];
            }
        } else {
            $result = ['ok' => true, 'message' => 'Credentials present and well-formed. No live check: the driver for this integration is not implemented yet.'];
        }

        if ($row) {
            $row->forceFill([
                'last_tested_at' => now(),
                'last_error' => $result['ok'] ? null : $result['message'],
                'status' => ! $row->is_enabled ? 'disabled' : ($result['ok'] ? 'connected' : 'error'),
            ])->save();
        }

        return ['ok' => (bool) $result['ok'], 'live' => $live, 'message' => $result['message'], 'errors' => $errors ?: (object) []];
    }

    public function disconnect(string $key): ?GymIntegration
    {
        $row = $this->find($key);
        $row?->forceFill(['credentials' => null, 'is_enabled' => false, 'status' => 'disabled', 'last_error' => null])->save();

        return $row;
    }
}
