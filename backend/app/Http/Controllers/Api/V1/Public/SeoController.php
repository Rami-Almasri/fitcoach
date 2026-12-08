<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Models\BlogPost;
use App\Models\CmsPage;
use App\Models\Coach;
use App\Models\MarketplaceListing;
use App\Services\Cms\SeoService;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** GET /public/seo/sitemap.xml?gym=slug and /public/seo/robots.txt?gym=slug */
class SeoController extends ApiController
{
    public function __construct(private SeoService $seo)
    {
    }

    public function sitemap(): Response
    {
        $gym = tenant()->gym();
        $limit = (int) config('fitcoach_cms.sitemap_limit', 5000);
        $urls = [];

        if ($this->seo->indexingEnabled($gym)) {
            $add = function (string $loc, $lastmod = null, string $freq = 'weekly', string $priority = '0.5') use (&$urls) {
                $urls[$loc] = [$loc, $lastmod, $freq, $priority];
            };

            $add($this->seo->url($gym, 'home'), null, 'daily', '1.0');

            CmsPage::query()->published()->orderBy('id')->limit($limit)->get(['id', 'slug', 'type', 'seo', 'updated_at'])
                ->each(function (CmsPage $p) use ($add, $gym) {
                    if (! empty($p->seo['noindex'])) {
                        return;
                    }
                    $p->type === 'home'
                        ? $add($this->seo->url($gym, 'home'), $p->updated_at, 'daily', '1.0')
                        : $add($this->seo->url($gym, 'page', $p->slug), $p->updated_at, $p->type === 'legal' ? 'yearly' : 'monthly', $p->type === 'legal' ? '0.3' : '0.7');
                });

            $posts = BlogPost::query()->live()->orderByDesc('published_at')->limit($limit)->get(['id', 'slug', 'seo', 'updated_at']);
            if ($posts->isNotEmpty()) {
                $add($this->seo->url($gym, 'blog'), $posts->first()->updated_at, 'daily', '0.8');
            }
            $posts->each(fn ($p) => empty($p->seo['noindex']) ? $add($this->seo->url($gym, 'post', $p->slug), $p->updated_at, 'monthly', '0.6') : null);

            $coaches = Coach::query()->where('is_public', true)->where('status', 'active')->orderBy('id')->limit($limit)->get(['id', 'slug', 'updated_at']);
            if ($coaches->isNotEmpty()) {
                $add($this->seo->url($gym, 'coaches'), null, 'weekly', '0.7');
            }
            $coaches->each(fn ($c) => $add($this->seo->url($gym, 'coach', $c->slug), $c->updated_at, 'monthly', '0.6'));

            if (features()->enabled('marketplace', $gym->id)) {
                $listings = MarketplaceListing::query()->published()->orderBy('id')->limit($limit)->get(['id', 'slug', 'updated_at']);
                if ($listings->isNotEmpty()) {
                    $add($this->seo->url($gym, 'programs'), null, 'weekly', '0.7');
                }
                $listings->each(fn ($l) => $add($this->seo->url($gym, 'program', $l->slug), $l->updated_at, 'weekly', '0.6'));
            }

            if (Schema::hasTable('exercises') && Schema::hasColumn('exercises', 'slug')) {
                $q = DB::table('exercises')->where(fn ($q) => $q->whereNull('gym_id')->orWhere('gym_id', $gym->id));
                if (Schema::hasColumn('exercises', 'status')) {
                    $q->where('status', 'published');
                }
                if (Schema::hasColumn('exercises', 'deleted_at')) {
                    $q->whereNull('deleted_at');
                }
                $q->orderBy('id')->limit($limit)->get(['slug', 'updated_at'])
                    ->each(fn ($e) => $add($this->seo->url($gym, 'exercise', $e->slug), $e->updated_at, 'monthly', '0.4'));
            }
        }

        $xml = new \XMLWriter();
        $xml->openMemory();
        $xml->startDocument('1.0', 'UTF-8');
        $xml->startElement('urlset');
        $xml->writeAttribute('xmlns', 'http://www.sitemaps.org/schemas/sitemap/0.9');
        foreach ($urls as [$loc, $lastmod, $freq, $priority]) {
            $xml->startElement('url');
            $xml->writeElement('loc', $loc);
            if ($lastmod) {
                $xml->writeElement('lastmod', \Illuminate\Support\Carbon::parse($lastmod)->toAtomString());
            }
            $xml->writeElement('changefreq', $freq);
            $xml->writeElement('priority', $priority);
            $xml->endElement();
        }
        $xml->endElement();
        $xml->endDocument();

        return response($xml->outputMemory(), 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    public function robots(): Response
    {
        $gym = tenant()->gym();
        $lines = ['User-agent: *'];
        if (! $this->seo->indexingEnabled($gym)) {
            $lines[] = 'Disallow: /';
        } else {
            $lines[] = 'Allow: /';
            foreach (config('fitcoach_cms.robots_disallow', []) as $path) {
                $lines[] = 'Disallow: '.$path;
            }
            $lines[] = '';
            $lines[] = 'Sitemap: '.url('/api/v1/public/seo/sitemap.xml').'?gym='.rawurlencode($gym->slug);
        }

        return response(implode("\n", $lines)."\n", 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
