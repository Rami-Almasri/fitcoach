<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Model;

/**
 * Validates that an id exists for a model *within the current tenant scope*
 * (global scopes apply, so tenant-owned and shared-library models are filtered correctly).
 *
 *   'coach_id' => ['nullable', BelongsToTenant::for(Coach::class)]
 */
class BelongsToTenant implements ValidationRule
{
    /** @param class-string<Model> $model */
    public function __construct(private string $model, private ?Closure $constraint = null)
    {
    }

    /** @param class-string<Model> $model */
    public static function for(string $model, ?Closure $constraint = null): self
    {
        return new self($model, $constraint);
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $values = is_array($value) ? $value : [$value];
        $values = array_filter($values, fn ($v) => $v !== null && $v !== '');
        if (empty($values)) {
            return;
        }

        $query = $this->model::query()->whereKey($values);
        if ($this->constraint) {
            ($this->constraint)($query);
        }

        if ($query->count() !== count(array_unique($values))) {
            $fail(__('validation.exists', ['attribute' => str_replace('_', ' ', $attribute)]));
        }
    }
}
