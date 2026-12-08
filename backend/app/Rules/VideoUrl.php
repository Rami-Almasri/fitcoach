<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * External video link: must be an https URL. YouTube and Vimeo links are recognised (provider + embed URL);
 * any other https URL is accepted as provider "external" (e.g. a CDN-hosted mp4).
 */
class VideoUrl implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null || $value === '') {
            return;
        }
        if (! is_string($value) || mb_strlen($value) > 500 || filter_var($value, FILTER_VALIDATE_URL) === false
            || strtolower((string) parse_url($value, PHP_URL_SCHEME)) !== 'https') {
            $fail('The '.str_replace('_', ' ', $attribute).' must be a valid https link (YouTube, Vimeo or a direct https video URL).');

            return;
        }
        $host = strtolower((string) parse_url($value, PHP_URL_HOST));
        if ((str_contains($host, 'youtube.com') || $host === 'youtu.be') && ! self::youtubeId($value)) {
            $fail('The '.str_replace('_', ' ', $attribute).' is not a valid YouTube video link.');
        }
        if (str_contains($host, 'vimeo.com') && ! self::vimeoId($value)) {
            $fail('The '.str_replace('_', ' ', $attribute).' is not a valid Vimeo video link.');
        }
    }

    public static function provider(?string $url): ?string
    {
        if (! $url) {
            return null;
        }
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));

        return match (true) {
            str_contains($host, 'youtube.com') || $host === 'youtu.be' => 'youtube',
            str_contains($host, 'vimeo.com') => 'vimeo',
            default => 'external',
        };
    }

    public static function embedUrl(?string $url): ?string
    {
        return match (self::provider($url)) {
            'youtube' => ($id = self::youtubeId($url)) ? "https://www.youtube.com/embed/{$id}" : null,
            'vimeo' => ($id = self::vimeoId($url)) ? "https://player.vimeo.com/video/{$id}" : null,
            'external' => $url,
            default => null,
        };
    }

    public static function youtubeId(string $url): ?string
    {
        if (preg_match('~(?:youtu\.be/|youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|live/|v/))([A-Za-z0-9_-]{11})~', $url, $m)) {
            return $m[1];
        }

        return null;
    }

    public static function vimeoId(string $url): ?string
    {
        if (preg_match('~vimeo\.com/(?:video/|channels/[^/]+/|groups/[^/]+/videos/)?(\d{6,12})~', $url, $m)) {
            return $m[1];
        }

        return null;
    }
}
