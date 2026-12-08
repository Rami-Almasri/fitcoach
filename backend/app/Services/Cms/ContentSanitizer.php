<?php

namespace App\Services\Cms;

/**
 * Server-side content hygiene. The CMS never stores HTML: markdown/text is stored raw with all tags
 * stripped and dangerous link schemes neutralized; the frontend renders a limited markdown subset.
 */
class ContentSanitizer
{
    /** Plain text: strip tags, collapse control chars, trim. */
    public static function text(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $value = strip_tags($value);
        $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? '';

        return trim($value);
    }

    /** Markdown: strip HTML tags and neutralize javascript:/data:/vbscript: link targets. */
    public static function markdown(?string $value): ?string
    {
        $value = self::text($value);
        if ($value === null) {
            return null;
        }

        return preg_replace('/\]\(\s*(?:javascript|data|vbscript)\s*:[^)]*\)/i', '](#)', $value) ?? '';
    }

    /** Apply to a string or {locale: string} map. */
    public static function translatable(mixed $value, bool $markdown = false): mixed
    {
        $fn = fn ($v) => is_string($v) ? ($markdown ? self::markdown($v) : self::text($v)) : $v;

        return is_array($value) ? array_map($fn, $value) : $fn($value);
    }

    /** True if the URL is a safe link target: site-relative path, anchor, https, mailto: or tel:. */
    public static function isSafeUrl(string $url): bool
    {
        if ($url === '') {
            return false;
        }
        if (str_starts_with($url, '#')) {
            return true;
        }
        if (str_starts_with($url, '/') && ! str_starts_with($url, '//')) {
            return ! preg_match('/[\s<>"]/', $url);
        }
        if (preg_match('/^mailto:[^\s@]+@[^\s@]+$/i', $url) || preg_match('/^tel:\+?[0-9 ()-]{3,20}$/i', $url)) {
            return true;
        }

        return (bool) preg_match('#^https://[^\s/$.?\#][^\s<>"]*$#i', $url);
    }
}
