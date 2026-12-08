<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Translatable text input: either a plain string (stored in the request locale) or an object {en: "...", ar: "..."}.
 *   'name' => ['required', new Translatable(150)]
 */
class Translatable implements ValidationRule
{
    public function __construct(private int $max = 255, private bool $requireOne = true)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null) {
            return;
        }
        $label = str_replace('_', ' ', $attribute);

        if (is_string($value)) {
            if (mb_strlen($value) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => $label, 'max' => $this->max]));
            }

            return;
        }

        if (! is_array($value) || array_is_list($value)) {
            $fail(__('validation.string', ['attribute' => $label]));

            return;
        }

        $filled = 0;
        foreach ($value as $locale => $text) {
            if (! is_string($locale) || ! preg_match('/^[a-z]{2}(-[A-Za-z]{2})?$/', $locale)) {
                $fail("The {$label} contains an invalid locale key.");

                return;
            }
            if ($text !== null && ! is_string($text)) {
                $fail(__('validation.string', ['attribute' => "{$label}.{$locale}"]));

                return;
            }
            if (is_string($text) && mb_strlen($text) > $this->max) {
                $fail(__('validation.max.string', ['attribute' => "{$label}.{$locale}", 'max' => $this->max]));

                return;
            }
            if (is_string($text) && trim($text) !== '') {
                $filled++;
            }
        }

        if ($this->requireOne && $filled === 0) {
            $fail(__('validation.required', ['attribute' => $label]));
        }
    }
}
