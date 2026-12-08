<?php

namespace App\Services\Cms;

use App\Http\Resources\Cms\PublicCoachResource;
use App\Http\Resources\Cms\PublicListingResource;
use App\Models\CmsPage;
use App\Models\Coach;
use App\Models\Faq;
use App\Models\Gym;
use App\Models\MarketplaceListing;
use App\Models\Media;
use App\Support\Cms\Localized;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

/**
 * Turns stored page sections into the public payload: localizes translatable values, maps media ids to URLs
 * and resolves dynamic sections (pricing → plans, coaches → public coaches, faq → FAQs, programs → marketplace).
 */
class SectionResolver
{
    /** @var array<int, Media> */
    private array $media = [];

    private ?Collection $faqsUsed = null;

    public function __construct(private SectionSchemaRegistry $registry, private SeoService $seo)
    {
    }

    public function page(CmsPage $page, Gym $gym): array
    {
        $sections = $page->sections->where('is_visible', true)->values();
        $this->preloadMedia($sections->map(fn ($s) => [$s->type, $s->data ?? []])->all());
        $this->faqsUsed = collect();

        $resolved = $sections->map(fn ($s) => [
            'id' => $s->id,
            'type' => $s->type,
            'order' => $s->order,
            'data' => $this->section($s->type, $s->data ?? []),
        ])->values()->all();

        $isHome = $page->type === 'home';
        $url = $isHome ? $this->seo->url($gym, 'home') : $this->seo->url($gym, 'page', $page->slug);
        $schemas = array_values(array_filter([
            $isHome ? $this->seo->organizationSchema($gym) : null,
            $this->seo->faqSchema($this->faqsUsed),
        ]));
        $schema = count($schemas) > 1
            ? ['@context' => 'https://schema.org', '@graph' => array_map(fn ($s) => array_diff_key($s, ['@context' => 1]), $schemas)]
            : ($schemas[0] ?? ['@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => $page->title, 'url' => $url]);

        $hero = collect($resolved)->firstWhere('type', 'hero');

        return [
            'id' => $page->id,
            'slug' => $page->slug,
            'title' => $page->title,
            'type' => $page->type,
            'template' => $page->template,
            'published_at' => $page->published_at?->toIso8601String(),
            'updated_at' => $page->updated_at?->toIso8601String(),
            'sections' => $resolved,
            'seo' => $this->seo->build($gym, [
                'seo' => $page->seo,
                'title' => $isHome ? null : $page->title,
                'description' => $hero['data']['subheading'] ?? null,
                'canonical' => $url,
                'image' => $hero['data']['background_media_url'] ?? null,
                'type' => 'website',
                'schema' => $schema,
            ]),
        ];
    }

    public function section(string $type, array $data): array
    {
        $out = $this->localize($this->registry->schema($type), $data);

        return match ($type) {
            'pricing' => $out + ['plans' => $this->plans($data)],
            'coaches' => $out + ['coaches' => $this->coaches($data)],
            'faq' => $out + ['faqs' => $this->faqs($data)],
            'programs' => $out + ['programs' => $this->programs($data)],
            'contact' => $out + ['contact' => $this->contact()],
            default => $out,
        };
    }

    private function localize(array $fields, array $data): array
    {
        $out = [];
        foreach ($data as $key => $value) {
            $spec = $fields[$key] ?? null;
            if (! $spec) {
                continue;
            }
            switch ($spec['type']) {
                case 'text':
                case 'markdown':
                    $out[$key] = Localized::pick($value);
                    break;
                case 'media':
                    $out[$key] = $value;
                    $media = $this->media[(int) $value] ?? null;
                    $out[preg_replace('/_id$/', '', $key).'_url'] = $media?->url();
                    $out[preg_replace('/_id$/', '', $key).'_thumbnail_url'] = $media?->url(true);
                    break;
                case 'list':
                    $out[$key] = array_map(fn ($item) => $this->localize($spec['of'], (array) $item), (array) $value);
                    break;
                default:
                    $out[$key] = $value;
            }
        }

        return $out;
    }

    /** Collect all media ids in all sections and load them in one query (public media of this gym only). */
    private function preloadMedia(array $sections): void
    {
        $ids = [];
        foreach ($sections as [$type, $data]) {
            $this->collectMediaIds($this->registry->schema($type), $data, $ids);
        }
        $ids = array_values(array_unique(array_filter($ids)));
        $this->media = $ids
            ? Media::query()->whereIn('id', $ids)->where('gym_id', tenant()->id())->where('is_private', false)->get()->keyBy('id')->all()
            : [];
    }

    private function collectMediaIds(array $fields, array $data, array &$ids): void
    {
        foreach ($fields as $key => $spec) {
            if (! isset($data[$key])) {
                continue;
            }
            if ($spec['type'] === 'media') {
                $ids[] = (int) $data[$key];
            } elseif ($spec['type'] === 'list') {
                foreach ((array) $data[$key] as $item) {
                    $this->collectMediaIds($spec['of'], (array) $item, $ids);
                }
            }
        }
    }

    private function plans(array $data): array
    {
        $class = 'App\\Models\\MembershipPlan';
        if (! class_exists($class) || ! Schema::hasTable('membership_plans')) {
            return [];
        }
        $query = $class::query();
        foreach (['is_public', 'is_active'] as $flag) {
            if (Schema::hasColumn('membership_plans', $flag)) {
                $query->where($flag, true);
            }
        }
        if (($data['mode'] ?? 'all_public') === 'selected') {
            $query->whereIn('id', $data['plan_ids'] ?? [0]);
        }
        if (Schema::hasColumn('membership_plans', 'sort_order')) {
            $query->orderBy('sort_order');
        }

        return $query->orderBy('id')->limit(24)->get()->map(function ($plan) {
            $attrs = $plan->getAttributes();
            $features = $plan->features ?? null;
            // Accept {en:[..], ar:[..]} or [{en, ar}, ...] or a plain list.
            $list = is_array($features) ? (Localized::isLocaleMap($features) ? (array) Localized::pick($features) : $features) : [];
            $list = array_values(array_filter(array_map(fn ($f) => is_array($f) ? Localized::pick($f) : $f, $list)));

            return array_filter([
                'id' => $plan->id,
                'name' => $plan->name,
                'description' => $plan->description,
                'price' => isset($attrs['price']) ? (string) $plan->price : null,
                'currency' => $attrs['currency'] ?? null,
                'billing_interval' => $attrs['billing_interval'] ?? null,
                'interval_count' => $attrs['interval_count'] ?? null,
                'duration_days' => $attrs['duration_days'] ?? null,
                'trial_days' => $attrs['trial_days'] ?? null,
                'features' => $list,
            ], fn ($v) => $v !== null);
        })->values()->all();
    }

    private function coaches(array $data): array
    {
        $query = Coach::query()->with('user')
            ->where('is_public', true)->where('status', 'active')
            ->whereHas('user', fn ($q) => $q->where('status', 'active'));
        if (($data['mode'] ?? 'all_public') === 'selected') {
            $ids = $data['coach_ids'] ?? [0];
            $query->whereIn('id', $ids)->orderByRaw('FIELD(id, '.implode(',', array_map('intval', $ids ?: [0])).')');
        } else {
            $query->orderBy('id');
        }

        return $query->limit((int) ($data['limit'] ?? 12))->get()
            ->map(fn ($c) => (new PublicCoachResource($c))->resolve(request()))->all();
    }

    private function faqs(array $data): array
    {
        $query = Faq::query()->published()->with('category');
        if (! empty($data['faq_ids'])) {
            $query->whereIn('id', $data['faq_ids']);
        } elseif (! empty($data['category_id'])) {
            $query->where('category_id', $data['category_id']);
        }
        $faqs = $query->orderBy('order')->orderBy('id')->limit((int) ($data['limit'] ?? 50))->get();
        $this->faqsUsed = ($this->faqsUsed ?? collect())->merge($faqs);

        return $faqs->map(fn ($f) => [
            'id' => $f->id,
            'question' => $f->question,
            'answer' => $f->answer,
            'category' => $f->category ? ['id' => $f->category->id, 'name' => $f->category->name] : null,
        ])->values()->all();
    }

    private function programs(array $data): array
    {
        if (! features()->enabled('marketplace')) {
            return [];
        }
        $query = MarketplaceListing::query()->published()->with(['coach.user', 'cover']);
        if (($data['mode'] ?? 'all_public') === 'selected') {
            $query->whereIn('id', $data['listing_ids'] ?? [0]);
        }

        return $query->orderByDesc('published_at')->limit((int) ($data['limit'] ?? 6))->get()
            ->map(fn ($l) => (new PublicListingResource($l))->resolve(request()))->all();
    }

    private function contact(): array
    {
        $gym = tenant()->gym();

        return [
            'email' => $gym?->email,
            'phone' => $gym?->phone,
            'address' => $gym?->address,
            'city' => $gym?->city,
            'country' => $gym?->country,
            'business_hours' => $gym?->business_hours ?? (object) [],
            'social_links' => collect($gym?->social_links ?? [])->filter()->all() ?: (object) [],
        ];
    }
}
