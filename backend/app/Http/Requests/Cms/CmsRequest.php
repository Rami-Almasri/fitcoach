<?php

namespace App\Http\Requests\Cms;

use App\Rules\Cms\Translatable;
use App\Services\Cms\ContentSanitizer;
use App\Support\Cms\Localized;
use Illuminate\Foundation\Http\FormRequest;

/** Base for CMS requests: authorization is done by route middleware; helpers for sanitized translatable input. */
abstract class CmsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** Validated translatable value, tag-stripped, normalized to {locale: text}. */
    public function translatable(string $key, bool $markdown = false): ?array
    {
        $value = $this->validated($key);
        if ($value === null) {
            return null;
        }

        return Localized::normalize(ContentSanitizer::translatable($value, $markdown));
    }

    /** Rules for a stored SEO override block. */
    protected function seoRules(string $prefix = 'seo'): array
    {
        return [
            $prefix => ['nullable', 'array:title,description,og_title,og_description,og_image_path,canonical,noindex'],
            "{$prefix}.title" => ['nullable', new Translatable(70)],
            "{$prefix}.description" => ['nullable', new Translatable(320)],
            "{$prefix}.og_title" => ['nullable', new Translatable(95)],
            "{$prefix}.og_description" => ['nullable', new Translatable(320)],
            "{$prefix}.og_image_path" => ['nullable', 'string', 'max:500'],
            "{$prefix}.canonical" => ['nullable', 'url:https', 'max:500'],
            "{$prefix}.noindex" => ['nullable', 'boolean'],
        ];
    }

    /** Sanitized SEO block. */
    public function seo(string $key = 'seo'): ?array
    {
        $seo = $this->validated($key);
        if (! is_array($seo)) {
            return null;
        }
        $out = [];
        foreach (['title', 'description', 'og_title', 'og_description'] as $f) {
            if (isset($seo[$f])) {
                $out[$f] = Localized::normalize(ContentSanitizer::translatable($seo[$f]));
            }
        }
        if (! empty($seo['og_image_path'])) {
            $out['og_image_path'] = ContentSanitizer::text($seo['og_image_path']);
        }
        if (! empty($seo['canonical'])) {
            $out['canonical'] = $seo['canonical'];
        }
        $out['noindex'] = (bool) ($seo['noindex'] ?? false);

        return $out;
    }

    protected function slugRule(): array
    {
        return ['string', 'max:160', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'];
    }
}
