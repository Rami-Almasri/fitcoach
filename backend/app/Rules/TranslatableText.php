<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Accepts either a plain string (stored in the current locale) or a {locale: string} map.
 *   'name' => ['required', new TranslatableText(120)]
 */
class TranslatableText implements ValidationRule
{
    public function __construct(private int $max = 255)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value)) {
            if (mb_strlen($value) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $this->max]));
            }

            return;
        }
        if (! is_array($value) || $value === []) {
            $fail(__('validation.string', ['attribute' => $attribute]));

            return;
        }
        foreach ($value as $locale => $text) {
            if (! is_string($locale) || ! preg_match('/^[a-z]{2}$/', $locale) || ! (is_string($text) || $text === null)) {
                $fail(__('validation.string', ['attribute' => $attribute]));

                return;
            }
            if (is_string($text) && mb_strlen($text) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $this->max]));

                return;
            }
        }
    }
}
