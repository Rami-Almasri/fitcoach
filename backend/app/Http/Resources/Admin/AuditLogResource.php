<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Audit entry. Values were scrubbed when written; they are scrubbed again here (defense in depth).
 *
 * @mixin \App\Models\AuditLog
 */
class AuditLogResource extends JsonResource
{
    private const SENSITIVE = ['password', 'token', 'secret', 'api_key', 'two_factor', 'remember', 'card', 'cvc', 'iban', 'body'];

    public function toArray(Request $request): array
    {
        $user = $this->relationLoaded('user') ? $this->user : null;

        return [
            'id' => $this->id,
            'gym_id' => $this->gym_id,
            'action' => $this->action,
            'auditable_type' => $this->auditable_type,
            'auditable_id' => $this->auditable_id,
            'user_id' => $this->user_id,
            'user' => $user ? ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'avatar_url' => $user->avatar_url] : null,
            'old_values' => self::scrub($this->old_values),
            'new_values' => self::scrub($this->new_values),
            'changed_fields' => array_values(array_unique(array_merge(array_keys($this->old_values ?? []), array_keys($this->new_values ?? [])))),
            'meta' => self::scrub($this->meta),
            'ip_address' => $this->ip_address,
            'user_agent' => $this->user_agent,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }

    public static function scrub(?array $values): ?array
    {
        if ($values === null) {
            return null;
        }
        foreach ($values as $key => $value) {
            foreach (self::SENSITIVE as $needle) {
                if (is_string($key) && str_contains(strtolower($key), $needle)) {
                    $values[$key] = '[redacted]';
                    continue 2;
                }
            }
            if (is_array($value)) {
                $values[$key] = self::scrub($value);
            }
        }

        return $values;
    }
}
