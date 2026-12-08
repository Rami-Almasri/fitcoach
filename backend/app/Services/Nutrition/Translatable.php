<?php

namespace App\Services\Nutrition;

use Illuminate\Database\Eloquent\Model;

/**
 * Helpers for translatable JSON inputs: a plain string (stored in the request locale)
 * or an object {en: "...", ar: "..."}.
 */
class Translatable
{
    public static function rule(int $max = 255, bool $required = true): \Closure
    {
        return function (string $attribute, mixed $value, \Closure $fail) use ($max, $required) {
            if (is_string($value)) {
                if (($required && trim($value) === '') || mb_strlen($value) > $max) {
                    $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => $max]));
                }

                return;
            }
            if (! is_array($value)) {
                $fail(__('validation.string', ['attribute' => $attribute]));

                return;
            }
            $hasText = false;
            foreach ($value as $locale => $text) {
                if (! is_string($locale) || ! preg_match('/^[a-z]{2}$/', $locale) || ($text !== null && ! is_string($text)) || mb_strlen((string) $text) > $max) {
                    $fail(__('validation.string', ['attribute' => $attribute]));

                    return;
                }
                $hasText = $hasText || trim((string) $text) !== '';
            }
            if ($required && ! $hasText) {
                $fail(__('validation.required', ['attribute' => $attribute]));
            }
        };
    }

    public static function fill(Model $model, string $field, mixed $value): void
    {
        if (is_array($value)) {
            $current = $model->exists ? $model->getTranslations($field) : [];
            $model->setTranslations($field, array_merge($current, array_filter($value, fn ($v) => $v !== null && $v !== '')));
        } elseif ($value !== null) {
            $model->setTranslation($field, app()->getLocale(), (string) $value);
        }
    }
}
