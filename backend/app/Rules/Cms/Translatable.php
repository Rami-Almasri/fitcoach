<?php

namespace App\Rules\Cms;

use App\Support\Cms\Localized;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Translatable input: a string (stored in the request locale) or an object {"en": "...", "ar": "..."}.
 *   'title' => ['required', new Translatable(150)]
 */
class Translatable implements ValidationRule
{
    public function __construct(private int $max = 255, private bool $requireValue = false)
    {
    }

    public static function max(int $max): self
    {
        return new self($max);
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null) {
            return;
        }
        if (is_string($value)) {
            if (mb_strlen($value) > $this->max) {
                $fail("The {$attribute} may not be greater than {$this->max} characters.");
            }

            return;
        }
        if (! is_array($value) || ! Localized::isLocaleMap($value)) {
            $fail("The {$attribute} must be a string or an object of translations.");

            return;
        }
        $hasValue = false;
        foreach ($value as $locale => $text) {
            if ($text !== null && ! is_string($text)) {
                $fail("The {$attribute}.{$locale} must be a string.");

                return;
            }
            if (is_string($text) && mb_strlen($text) > $this->max) {
                $fail("The {$attribute}.{$locale} may not be greater than {$this->max} characters.");
            }
            $hasValue = $hasValue || (is_string($text) && trim($text) !== '');
        }
        if ($this->requireValue && ! $hasValue) {
            $fail("The {$attribute} field is required.");
        }
    }
}
