<?php

namespace App\Services\Cms;

use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PageService
{
    /** Create or update a page and (optionally) replace its sections — one transaction. */
    public function save(CmsPage $page, array $attributes, ?array $sections, ?User $user): CmsPage
    {
        return DB::transaction(function () use ($page, $attributes, $sections, $user) {
            $page->fill($attributes);
            if (! $page->exists) {
                $page->created_by = $user?->id;
                $page->type ??= 'page';
                $page->status ??= 'draft';
            }
            $page->updated_by = $user?->id;
            if ($page->status === 'published' && ! $page->published_at) {
                $page->published_at = now();
            }
            $page->save();

            if ($sections !== null) {
                $this->syncSections($page, $sections);
            }

            return $page->load('sections');
        });
    }

    /** Replace the page's sections with the given ordered list (existing ids are updated, missing ids deleted). */
    public function syncSections(CmsPage $page, array $sections): void
    {
        $existing = $page->sections()->get()->keyBy('id');
        $keep = [];
        foreach (array_values($sections) as $order => $s) {
            $section = ($s['id'] ?? null) && $existing->has($s['id']) ? $existing[$s['id']] : new CmsSection(['page_id' => $page->id]);
            $section->fill([
                'type' => $s['type'],
                'order' => $order,
                'is_visible' => $s['is_visible'] ?? true,
                'data' => $s['data'] ?? [],
            ])->save();
            $keep[] = $section->id;
        }
        CmsSection::where('page_id', $page->id)->whereNotIn('id', $keep ?: [0])->delete();
        $page->touch();
    }

    /** @param array<int,int> $ids ordered section ids (all sections of the page) */
    public function reorder(CmsPage $page, array $ids): void
    {
        $owned = CmsSection::where('page_id', $page->id)->pluck('id')->all();
        if (array_diff($ids, $owned) || count(array_unique($ids)) !== count($ids)) {
            throw ValidationException::withMessages(['ids' => ['The ids must be sections of this page.']]);
        }
        DB::transaction(function () use ($ids, $page) {
            foreach (array_values($ids) as $order => $id) {
                CmsSection::where('page_id', $page->id)->whereKey($id)->update(['order' => $order]);
            }
            // Sections not listed go to the end, keeping relative order.
            $rest = CmsSection::where('page_id', $page->id)->whereNotIn('id', $ids ?: [0])->orderBy('order')->pluck('id');
            foreach ($rest as $i => $id) {
                CmsSection::whereKey($id)->update(['order' => count($ids) + $i]);
            }
        });
    }

    public function duplicate(CmsPage $page, ?User $user): CmsPage
    {
        return DB::transaction(function () use ($page, $user) {
            $base = Str::limit($page->slug, 150, '').'-copy';
            $slug = $base;
            $n = 2;
            while (CmsPage::withTrashed()->where('slug', $slug)->exists()) {
                $slug = $base.'-'.$n++;
            }
            $title = collect($page->getTranslations('title'))->map(fn ($t) => Str::limit($t, 140, '').' (copy)')->all();

            $copy = new CmsPage();
            $copy->fill([
                'slug' => $slug,
                'title' => $title,
                'type' => $page->type === 'home' ? 'page' : $page->type,
                'template' => $page->template,
                'status' => 'draft',
                'seo' => $page->seo,
                'show_in_nav' => false,
                'nav_location' => $page->nav_location,
                'nav_order' => $page->nav_order,
                'created_by' => $user?->id,
                'updated_by' => $user?->id,
            ]);
            $copy->gym_id = $page->gym_id;
            $copy->save();

            foreach ($page->sections()->get() as $section) {
                CmsSection::create([
                    'page_id' => $copy->id,
                    'type' => $section->type,
                    'order' => $section->order,
                    'is_visible' => $section->is_visible,
                    'data' => $section->data,
                ]);
            }

            return $copy->load('sections');
        });
    }

    /** Issue (or reuse) a preview token so drafts can be viewed on the public endpoint. */
    public function previewToken(CmsPage $page): array
    {
        if (! $page->preview_token || ! $page->preview_expires_at || $page->preview_expires_at->isPast()) {
            $page->forceFill([
                'preview_token' => Str::random(48),
                'preview_expires_at' => now()->addHours((int) config('fitcoach_cms.preview_ttl_hours', 24)),
            ])->saveQuietly();
        }

        return ['token' => $page->preview_token, 'expires_at' => $page->preview_expires_at->toIso8601String()];
    }
}
