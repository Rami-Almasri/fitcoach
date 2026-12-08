<?php

namespace App\Services\Cms;

use App\Models\BlogPost;
use App\Models\Coach;
use App\Models\Gym;
use App\Models\MarketplaceListing;
use App\Support\Cms\Localized;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Builds the `seo` block returned by every public resource and the JSON-LD (schema.org) objects.
 *
 *   seo: {title, description, canonical, robots, og:{title,description,image,type,url,site_name,locale},
 *         twitter:{card,title,description,image}, schema:{...JSON-LD}}
 */
class SeoService
{
    /** Absolute public URL for a site path key from config('fitcoach_cms.paths'). */
    public function url(Gym $gym, string $key, ?string $slug = null): string
    {
        $pattern = config("fitcoach_cms.paths.{$key}", '/');
        $path = str_replace('{slug}', rawurlencode((string) $slug), $pattern);
        [$base, $tenantQuery] = $this->base($gym);

        return rtrim($base, '/').($path === '/' ? '/' : $path).($tenantQuery ? '?gym='.rawurlencode($gym->slug) : '');
    }

    /** @return array{0: string, 1: bool} [base url, needs ?gym= query] */
    public function base(Gym $gym): array
    {
        if ($gym->website && preg_match('#^https?://#i', $gym->website)) {
            return [rtrim($gym->website, '/'), false];
        }

        return [rtrim((string) config('app.frontend_url', config('app.url')), '/'), true];
    }

    public function siteName(Gym $gym): string
    {
        return (string) ($gym->resolvedBranding()['app_name'] ?? $gym->name);
    }

    public function indexingEnabled(Gym $gym): bool
    {
        return (bool) settings()->get('seo.indexing_enabled', true, $gym->id);
    }

    /**
     * @param  array{title?: ?string, description?: ?string, canonical?: ?string, image?: ?string, type?: string, noindex?: bool, schema?: ?array, seo?: ?array}  $o
     *                                                                                                                                                              `seo` = stored per-entity overrides {title, description, og_title, og_description, og_image_path, canonical, noindex}
     */
    public function build(Gym $gym, array $o): array
    {
        $stored = $o['seo'] ?? [];
        $siteName = $this->siteName($gym);
        $defaultTitle = settings()->get('seo.default_title', null, $gym->id) ?: $siteName;
        $defaultDescription = settings()->get('seo.default_description', null, $gym->id) ?: $gym->description;

        $baseTitle = Localized::pick($stored['title'] ?? null) ?: ($o['title'] ?? null);
        $title = $baseTitle ? Str::limit(strip_tags((string) $baseTitle), 60, '').' | '.$siteName : $defaultTitle;
        $description = Localized::pick($stored['description'] ?? null) ?: ($o['description'] ?? null) ?: $defaultDescription;
        $description = $description ? Str::limit(trim(preg_replace('/\s+/', ' ', strip_tags((string) $description))), 160) : null;

        $image = $this->imageUrl($stored['og_image_path'] ?? null) ?? ($o['image'] ?? null)
            ?? $this->imageUrl(settings()->get('seo.og_image', null, $gym->id))
            ?? $gym->fileUrl($gym->cover_path) ?? $gym->fileUrl($gym->logo_path);

        $canonical = ($stored['canonical'] ?? null) ?: ($o['canonical'] ?? $this->url($gym, 'home'));
        $noindex = ! $this->indexingEnabled($gym) || ! empty($stored['noindex']) || ! empty($o['noindex']);
        $ogTitle = Localized::pick($stored['og_title'] ?? null) ?: $title;
        $ogDescription = Localized::pick($stored['og_description'] ?? null) ?: $description;

        return [
            'title' => $title,
            'description' => $description,
            'canonical' => $canonical,
            'robots' => $noindex ? 'noindex, nofollow' : 'index, follow',
            'og' => [
                'title' => $ogTitle,
                'description' => $ogDescription,
                'image' => $image,
                'type' => $o['type'] ?? 'website',
                'url' => $canonical,
                'site_name' => $siteName,
                'locale' => app()->getLocale(),
            ],
            'twitter' => [
                'card' => $image ? 'summary_large_image' : 'summary',
                'title' => $ogTitle,
                'description' => $ogDescription,
                'image' => $image,
            ],
            'schema' => $o['schema'] ?? null,
        ];
    }

    /** Site-wide SEO meta (verification tags, defaults). */
    public function site(Gym $gym): array
    {
        return [
            'site_name' => $this->siteName($gym),
            'default_title' => settings()->get('seo.default_title', null, $gym->id) ?: $this->siteName($gym),
            'default_description' => settings()->get('seo.default_description', null, $gym->id) ?: $gym->description,
            'google_site_verification' => settings()->get('seo.google_site_verification', null, $gym->id),
            'indexing_enabled' => $this->indexingEnabled($gym),
            'home_url' => $this->url($gym, 'home'),
        ];
    }

    private function imageUrl(?string $value): ?string
    {
        if (! $value) {
            return null;
        }
        if (preg_match('#^https?://#i', $value)) {
            return $value;
        }

        return \Illuminate\Support\Facades\Storage::disk('public')->url($value);
    }

    // ---- JSON-LD builders -------------------------------------------------

    public function organizationSchema(Gym $gym): array
    {
        $sameAs = collect($gym->social_links ?? [])->filter(fn ($v) => is_string($v) && str_starts_with($v, 'http'))->values()->all();
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => ['Organization', 'HealthClub'],
            'name' => $gym->name,
            'url' => $this->url($gym, 'home'),
            'description' => $gym->description,
            'logo' => $gym->fileUrl($gym->logo_path),
            'image' => $gym->fileUrl($gym->cover_path),
            'email' => $gym->email,
            'telephone' => $gym->phone,
            'sameAs' => $sameAs ?: null,
        ];
        if ($gym->address || $gym->city) {
            $schema['address'] = array_filter([
                '@type' => 'PostalAddress',
                'streetAddress' => $gym->address,
                'addressLocality' => $gym->city,
                'addressCountry' => $gym->country,
            ]);
        }
        $hours = $this->openingHours($gym->business_hours ?? []);
        if ($hours) {
            $schema['openingHours'] = $hours;
        }

        return array_filter($schema, fn ($v) => $v !== null);
    }

    public function personSchema(Coach $coach, Gym $gym, string $url): array
    {
        return array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'Person',
            'name' => $coach->user?->name,
            'jobTitle' => $coach->specialization,
            'description' => $coach->bio,
            'image' => $coach->user?->avatar_url,
            'url' => $url,
            'worksFor' => ['@type' => 'Organization', 'name' => $gym->name, 'url' => $this->url($gym, 'home')],
            'hasCredential' => collect($coach->certifications ?? [])->map(fn ($c) => [
                '@type' => 'EducationalOccupationalCredential',
                'name' => is_array($c) ? ($c['name'] ?? null) : $c,
            ])->values()->all() ?: null,
            'sameAs' => collect($coach->social_links ?? [])->filter(fn ($v) => is_string($v) && str_starts_with($v, 'http'))->values()->all() ?: null,
        ], fn ($v) => $v !== null);
    }

    public function articleSchema(BlogPost $post, Gym $gym, string $url, ?string $image): array
    {
        return array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => Str::limit((string) $post->title, 110, ''),
            'description' => $post->excerpt,
            'image' => $image,
            'datePublished' => $post->published_at?->toIso8601String(),
            'dateModified' => $post->updated_at?->toIso8601String(),
            'author' => $post->author ? ['@type' => 'Person', 'name' => $post->author->name] : null,
            'publisher' => ['@type' => 'Organization', 'name' => $gym->name, 'logo' => $gym->fileUrl($gym->logo_path)],
            'mainEntityOfPage' => $url,
            'wordCount' => null,
        ], fn ($v) => $v !== null);
    }

    public function productSchema(MarketplaceListing $listing, Gym $gym, string $url, ?string $image): array
    {
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'Product',
            'name' => $listing->title,
            'description' => $listing->description,
            'image' => $image,
            'url' => $url,
            'brand' => ['@type' => 'Organization', 'name' => $gym->name],
            'offers' => [
                '@type' => 'Offer',
                'price' => (string) $listing->price,
                'priceCurrency' => $listing->currency,
                'availability' => 'https://schema.org/InStock',
                'url' => $url,
            ],
        ];
        if ($listing->rating_count > 0) {
            $schema['aggregateRating'] = [
                '@type' => 'AggregateRating',
                'ratingValue' => $listing->rating_avg,
                'reviewCount' => $listing->rating_count,
            ];
        }

        return array_filter($schema, fn ($v) => $v !== null);
    }

    /** @param Collection<int, \App\Models\Faq> $faqs */
    public function faqSchema(Collection $faqs): ?array
    {
        if ($faqs->isEmpty()) {
            return null;
        }

        return [
            '@context' => 'https://schema.org',
            '@type' => 'FAQPage',
            'mainEntity' => $faqs->map(fn ($f) => [
                '@type' => 'Question',
                'name' => $f->question,
                'acceptedAnswer' => ['@type' => 'Answer', 'text' => $f->answer],
            ])->values()->all(),
        ];
    }

    private function openingHours(array $hours): array
    {
        $map = ['mon' => 'Mo', 'tue' => 'Tu', 'wed' => 'We', 'thu' => 'Th', 'fri' => 'Fr', 'sat' => 'Sa', 'sun' => 'Su'];
        $out = [];
        foreach ($hours as $day => $range) {
            if (isset($map[$day]) && is_array($range) && count($range) === 2 && is_string($range[0])) {
                $out[] = "{$map[$day]} {$range[0]}-{$range[1]}";
            }
        }

        return $out;
    }
}
