<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Models\CmsPage;
use App\Models\Faq;
use App\Models\FaqCategory;
use App\Services\Cms\SectionResolver;
use App\Services\Cms\SeoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public website content for the gym resolved from ?gym= / X-Gym-Slug. */
class CmsController extends ApiController
{
    /** GET /public/pages/{slug} — published pages only (drafts visible with a valid ?preview_token=). Slug "home" falls back to the page of type home. */
    public function page(Request $request, string $slug, SectionResolver $resolver): JsonResponse
    {
        $token = (string) $request->query('preview_token', '');
        $query = CmsPage::query()->with('sections');

        $page = (clone $query)->where('slug', $slug)->first()
            ?? ($slug === 'home' ? (clone $query)->where('type', 'home')->orderByDesc('status')->first() : null);

        $previewing = $page && $token !== '' && $page->preview_token
            && hash_equals($page->preview_token, $token) && $page->preview_expires_at?->isFuture();

        if (! $page || (! $page->isLive() && ! $previewing)) {
            return $this->error(__('api.not_found'), 404);
        }

        $data = $resolver->page($page, tenant()->gym());
        if ($previewing) {
            $data['preview'] = true;
            $data['seo']['robots'] = 'noindex, nofollow';
        }

        return $this->success($data);
    }

    /** GET /public/navigation — header/footer links, social links, contact info and site SEO meta. */
    public function navigation(SeoService $seo): JsonResponse
    {
        $gym = tenant()->gym();
        $pages = CmsPage::query()->published()->where('show_in_nav', true)
            ->orderBy('nav_order')->orderBy('id')->get(['id', 'slug', 'title', 'type', 'nav_location', 'nav_order']);

        $link = fn (CmsPage $p) => [
            'id' => $p->id,
            'label' => $p->title,
            'slug' => $p->slug,
            'type' => $p->type,
            'path' => $p->type === 'home' ? '/' : '/'.$p->slug,
            'url' => $p->type === 'home' ? $seo->url($gym, 'home') : $seo->url($gym, 'page', $p->slug),
        ];

        $legal = CmsPage::query()->published()->where('type', 'legal')->orderBy('nav_order')->get(['id', 'slug', 'title', 'type']);

        return $this->success([
            'header' => $pages->filter(fn ($p) => in_array($p->nav_location, ['header', 'both'], true))->map($link)->values(),
            'footer' => $pages->filter(fn ($p) => in_array($p->nav_location, ['footer', 'both'], true))->map($link)->values(),
            'legal' => $legal->map($link)->values(),
            'social_links' => collect($gym->social_links ?? [])->filter()->all() ?: (object) [],
            'contact' => [
                'email' => $gym->email,
                'phone' => $gym->phone,
                'address' => $gym->address,
                'city' => $gym->city,
                'country' => $gym->country,
                'business_hours' => $gym->business_hours ?? (object) [],
            ],
            'modules' => [
                'blog' => true,
                'faq' => true,
                'coaches' => true,
                'programs' => features()->enabled('marketplace'),
            ],
            'site' => $seo->site($gym),
        ]);
    }

    /** GET /public/faqs — published FAQs grouped by category (+ FAQPage JSON-LD). */
    public function faqs(Request $request, SeoService $seo): JsonResponse
    {
        $faqs = Faq::query()->published()
            ->when($request->query('category'), fn ($q, $slug) => $q->whereHas('category', fn ($c) => $c->where('slug', $slug)))
            ->orderBy('order')->orderBy('id')->limit(500)->get();
        $categories = FaqCategory::query()->orderBy('order')->orderBy('id')->get()->keyBy('id');

        $groups = $faqs->groupBy(fn ($f) => $f->category_id ?? 0)
            ->sortBy(fn ($items, $catId) => $catId ? ($categories[$catId]->order ?? 0) : PHP_INT_MAX)
            ->map(fn ($items, $catId) => [
                'category' => $catId && isset($categories[$catId])
                    ? ['id' => $catId, 'slug' => $categories[$catId]->slug, 'name' => $categories[$catId]->name]
                    : null,
                'items' => $items->map(fn ($f) => ['id' => $f->id, 'question' => $f->question, 'answer' => $f->answer])->values(),
            ])->values();

        $gym = tenant()->gym();

        return $this->success([
            'groups' => $groups,
            'seo' => $seo->build($gym, [
                'title' => 'FAQ',
                'canonical' => $seo->url($gym, 'faq'),
                'schema' => $seo->faqSchema($faqs),
            ]),
        ]);
    }
}
