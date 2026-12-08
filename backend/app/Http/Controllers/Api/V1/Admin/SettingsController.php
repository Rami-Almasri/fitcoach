<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\UpdateSettingsRequest;
use App\Models\Role;
use App\Models\Setting;
use App\Services\Settings\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Typed settings. Gym admins read resolved values and write gym overrides; a super admin
 * without a selected gym edits the platform defaults. Secret settings are never returned
 * nor written to the audit log.
 */
class SettingsController extends AdminController
{
    /** Settings whose value must be the name of a role in the gym. */
    private const ROLE_KEYS = ['general.default_player_role', 'general.default_coach_role', 'general.owner_role'];

    public function __construct(private SettingsService $settings)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->success($this->payload($request->query('group')));
    }

    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        $gymId = $this->gymId();
        $values = $request->validated('values');
        $this->validateRoleKeys($values, $gymId);

        $before = $this->settings->resolved($gymId);
        $this->settings->setMany($values, $gymId);
        $after = $this->settings->resolved($gymId);

        $this->auditChanges($values, $before, $after, $gymId);

        return $this->success($this->payload(), __('admin.settings_saved'));
    }

    /** Remove gym overrides (back to platform values) — or platform rows (back to definition defaults). */
    public function reset(Request $request): JsonResponse
    {
        abort_unless($request->user()->can('settings.manage'), 403);
        $data = $request->validate(['keys' => ['required', 'array', 'min:1'], 'keys.*' => ['string', 'distinct']]);
        $gymId = $this->gymId();
        $unknown = array_diff($data['keys'], array_keys($this->settings->definitions()));
        if ($unknown) {
            throw ValidationException::withMessages(['keys' => [__('validation.in', ['attribute' => implode(', ', $unknown)])]]);
        }

        Setting::query()->where('gym_id', $gymId)->whereIn('key', $data['keys'])->delete();
        $this->settings->flush($gymId);
        audit('settings.reset', null, ['scope' => $gymId ? 'gym' : 'platform', 'keys' => array_values($data['keys'])]);

        return $this->success($this->payload(), __('admin.settings_saved'));
    }

    private function payload(?string $onlyGroup = null): array
    {
        $gymId = $this->gymId();
        $resolved = $this->settings->resolved($gymId);
        $overridden = Setting::query()->where('gym_id', $gymId)->pluck('key')->flip();
        $platform = $gymId ? $this->settings->resolved(null) : null;

        $groups = [];
        foreach ($this->settings->definitions() as $key => $def) {
            if ($onlyGroup && $def['group'] !== $onlyGroup) {
                continue;
            }
            $secret = $this->isSecret($key, $def);
            $value = $resolved[$key] ?? null;
            $groups[$def['group']][] = [
                'key' => $key,
                'group' => $def['group'],
                'type' => $def['type'],
                'options' => $def['options'] ?? null,
                'default' => $secret ? null : ($def['default'] ?? null),
                'platform_value' => $secret || $platform === null ? null : ($platform[$key] ?? null),
                'value' => $secret ? null : $value,
                'has_value' => $value !== null && $value !== '',
                'is_secret' => $secret,
                'is_overridden' => $overridden->has($key),
                'rules' => array_values(array_filter($this->settings->rulesFor($def), 'is_string')),
            ];
        }

        return [
            'scope' => $gymId ? 'gym' : 'platform',
            'gym_id' => $gymId,
            'groups' => collect($groups)->map(fn ($settings, $group) => ['group' => $group, 'settings' => $settings])->values()->all(),
        ];
    }

    private function validateRoleKeys(array $values, ?int $gymId): void
    {
        $errors = [];
        foreach (self::ROLE_KEYS as $key) {
            if (! array_key_exists($key, $values) || ! is_string($values[$key])) {
                continue;
            }
            $exists = Role::where('name', $values[$key])
                ->when($gymId, fn ($q) => $q->where('gym_id', $gymId), fn ($q) => $q->whereNull('gym_id'))
                ->exists();
            if (! $exists) {
                $errors[$key] = [__('admin.unknown_role', ['role' => $values[$key]])];
            }
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }
    }

    private function auditChanges(array $values, array $before, array $after, ?int $gymId): void
    {
        $defs = $this->settings->definitions();
        $old = [];
        $new = [];
        foreach (array_keys($values) as $key) {
            if (($before[$key] ?? null) === ($after[$key] ?? null)) {
                continue;
            }
            if ($this->isSecret($key, $defs[$key] ?? [])) {
                $new[$key] = '[changed]';
                continue;
            }
            $old[$key] = $before[$key] ?? null;
            $new[$key] = $after[$key] ?? null;
        }
        if ($new) {
            audit('settings.updated', null, ['scope' => $gymId ? 'gym' : 'platform'], $old, $new);
        }
    }

    private function isSecret(string $key, array $def): bool
    {
        return ($def['secret'] ?? false) || ($def['type'] ?? null) === 'secret'
            || (bool) preg_match('/(secret|password|token|api_key|private_key)/i', $key);
    }
}
