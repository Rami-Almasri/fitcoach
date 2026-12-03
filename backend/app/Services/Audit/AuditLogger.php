<?php

namespace App\Services\Audit;

use App\Models\AuditLog;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;

class AuditLogger
{
    /** Keys whose values must never be persisted in audit logs. */
    private const SENSITIVE = ['password', 'token', 'secret', 'api_key', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token', 'card', 'cvc'];

    private bool $enabled = true;

    public function disable(): void
    {
        $this->enabled = false;
    }

    public function enable(): void
    {
        $this->enabled = true;
    }

    public function model(string $event, Model $model, array $old = [], array $new = [], array $meta = []): void
    {
        $short = strtolower(class_basename($model));
        $this->log("{$short}.{$event}", $model, $old, $new, $meta);
    }

    public function log(string $action, ?Model $subject = null, array $old = [], array $new = [], array $meta = []): void
    {
        if (! $this->enabled) {
            return;
        }

        try {
            $request = app()->runningInConsole() && ! app()->runningUnitTests() ? null : request();
            $gymId = $subject?->getAttribute('gym_id') ?? app(TenantContext::class)->id();

            AuditLog::create([
                'gym_id' => $gymId,
                'user_id' => auth()->id(),
                'action' => $action,
                'auditable_type' => $subject ? $subject->getMorphClass() : null,
                'auditable_id' => $subject?->getKey(),
                'old_values' => $this->scrub($old) ?: null,
                'new_values' => $this->scrub($new) ?: null,
                'meta' => $this->scrub($meta) ?: null,
                'ip_address' => $request?->ip(),
                'user_agent' => $request ? substr((string) $request->userAgent(), 0, 500) : null,
            ]);
        } catch (\Throwable $e) {
            // Auditing must never break the business operation.
            Log::warning('Audit log failed', ['action' => $action, 'error' => $e->getMessage()]);
        }
    }

    private function scrub(array $values): array
    {
        foreach ($values as $key => $value) {
            foreach (self::SENSITIVE as $needle) {
                if (str_contains(strtolower((string) $key), $needle)) {
                    $values[$key] = '[redacted]';
                    continue 2;
                }
            }
            if (is_array($value)) {
                $values[$key] = $this->scrub($value);
            }
        }

        return $values;
    }
}
