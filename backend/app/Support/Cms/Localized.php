<?php

namespace App\Support\Cms;

/**
 * Helpers for "translatable values" stored inside JSON blobs (section data, SEO blocks,
 * translatable lists) where spatie/laravel-translatable does not apply.
 * A translatable value is either a plain string or a map {locale: value}.
 */
class Localized
{
    /** Pick the value for the current (or given) locale, falling back to the app fallback locale, then any value. */
    public static function pick(mixed $value, ?string $locale = null): mixed
    {
        if (! is_array($value) || ! self::isLocaleMap($value)) {
            return $value;
        }
        $locale ??= app()->getLocale();
        $fallback = config('app.fallback_locale', 'en');

        foreach ([$locale, $fallback] as $code) {
            if (array_key_exists($code, $value) && $value[$code] !== null && $value[$code] !== '' && $value[$code] !== []) {
                return $value[$code];
            }
        }
        foreach ($value as $v) {
            if ($v !== null && $v !== '' && $v !== []) {
                return $v;
            }
        }

        return null;
    }

    /** Normalize a string or locale map into a locale map. */
    public static function normalize(mixed $value, ?string $locale = null): ?array
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_array($value)) {
            return $value;
        }

        return [$locale ?? app()->getLocale() => $value];
    }

    /** True when every key looks like a locale code (en, ar, pt_BR, zh-Hant). */
    public static function isLocaleMap(array $value): bool
    {
        if ($value === [] || array_is_list($value)) {
            return false;
        }
        foreach (array_keys($value) as $key) {
            if (! is_string($key) || ! preg_match('/^[a-z]{2}([_-][A-Za-z]{2,4})?$/', $key)) {
                return false;
            }
        }

        return true;
    }
}
