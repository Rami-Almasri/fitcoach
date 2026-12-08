<?php

namespace App\Support\Admin;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/** Helpers for spatie/laravel-translatable input (string in request locale, or {locale: text}). */
class Translatable
{
    /** Normalize request input into a {locale: text} map (empty strings removed). */
    public static function normalize(mixed $value): ?array
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_string($value)) {
            return [app()->getLocale() => $value];
        }

        return array_filter((array) $value, fn ($v) => $v !== null && $v !== '');
    }

    /**
     * Apply translatable input onto a model attribute:
     *  - string → sets the request locale only (other locales kept)
     *  - {locale: text} → replaces the full set of translations
     *  - null/'' → clears the attribute
     */
    public static function fill(Model $model, string $attribute, mixed $value): void
    {
        $map = self::normalize($value);
        if ($map === null || $map === []) {
            $model->forgetTranslations($attribute, true);

            return;
        }
        if (is_string($value)) {
            $model->setTranslation($attribute, app()->getLocale(), $value);

            return;
        }
        $model->replaceTranslations($attribute, $map);
    }

    /** Best-effort slug source from translatable input (prefers English). */
    public static function slugSource(mixed $value): string
    {
        $map = self::normalize($value) ?? [];

        return Str::slug($map['en'] ?? (reset($map) ?: '')) ?: Str::lower(Str::random(8));
    }
}
