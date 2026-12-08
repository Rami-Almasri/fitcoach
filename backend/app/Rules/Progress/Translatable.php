<?php

namespace App\Rules\Progress;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Accepts a plain string (stored in the current locale) or a {locale: string} object.
 */
class Translatable implements ValidationRule
{
    public function __construct(private int $max = 255, private bool $requireValue = true)
    {
    }

    public static function make(int $max = 255): self
    {
        return new self($max);
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value)) {
            if (mb_strlen($value) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $this->max]));
            }

            return;
        }
        if (! is_array($value) || array_is_list($value) && $value !== []) {
            $fail(__('validation.string', ['attribute' => $attribute]));

            return;
        }
        $hasValue = false;
        foreach ($value as $locale => $text) {
            if (! is_string($locale) || ! preg_match('/^[a-z]{2}(_[A-Z]{2})?$/', $locale) || ($text !== null && ! is_string($text))) {
                $fail(__('validation.string', ['attribute' => $attribute]));

                return;
            }
            if ($text !== null && mb_strlen($text) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $this->max]));

                return;
            }
            $hasValue = $hasValue || trim((string) $text) !== '';
        }
        if ($this->requireValue && ! $hasValue) {
            $fail(__('validation.required', ['attribute' => $attribute]));
        }
    }
}
