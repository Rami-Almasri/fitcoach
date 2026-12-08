<?php

namespace App\Rules\Training;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Accepts a plain string (stored in the current locale) or a {locale: string} object. */
class TranslatableText implements ValidationRule
{
    public function __construct(private int $max = 255)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null) {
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
        foreach ($value as $locale => $text) {
            if (! is_string($locale) || ! preg_match('/^[a-z]{2}(-[A-Za-z]{2})?$/', $locale)
                || ($text !== null && (! is_string($text) || mb_strlen($text) > $this->max))) {
                $fail(__('validation.string', ['attribute' => $attribute]));

                return;
            }
        }
        if (! collect($value)->filter(fn ($t) => is_string($t) && trim($t) !== '')->count()) {
            $fail(__('validation.required', ['attribute' => $attribute]));
        }
    }
}
