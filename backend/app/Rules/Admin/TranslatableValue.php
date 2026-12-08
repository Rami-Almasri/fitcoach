<?php

namespace App\Rules\Admin;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Accepts either a plain string (stored in the request locale) or a {locale: string} map.
 *   'name' => ['required', new TranslatableValue(max: 150, required: true)]
 */
class TranslatableValue implements ValidationRule
{
    public function __construct(private int $max = 255, private bool $required = false)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null || $value === '') {
            if ($this->required) {
                $fail(__('validation.required', ['attribute' => $attribute]));
            }

            return;
        }

        if (is_string($value)) {
            if (mb_strlen($value) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $this->max]));
            }

            return;
        }

        if (! is_array($value) || array_is_list($value)) {
            $fail(__('validation.string', ['attribute' => $attribute]));

            return;
        }

        $filled = 0;
        foreach ($value as $locale => $text) {
            if (! is_string($locale) || ! preg_match('/^[a-z]{2}(_[A-Za-z]{2})?$/', $locale)) {
                $fail(__('validation.in', ['attribute' => $attribute]));

                return;
            }
            if ($text !== null && ! is_string($text)) {
                $fail(__('validation.string', ['attribute' => "{$attribute}.{$locale}"]));

                return;
            }
            if (is_string($text) && mb_strlen($text) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => "{$attribute}.{$locale}", 'max' => $this->max]));

                return;
            }
            if (is_string($text) && trim($text) !== '') {
                $filled++;
            }
        }

        if ($this->required && $filled === 0) {
            $fail(__('validation.required', ['attribute' => $attribute]));
        }
    }
}
