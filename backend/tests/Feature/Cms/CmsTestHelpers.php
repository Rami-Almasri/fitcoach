<?php

namespace Tests\Feature\Cms;

use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Models\Gym;

trait CmsTestHelpers
{
    protected function enable(Gym $gym, array $features): void
    {
        features()->setForGym($gym->id, array_fill_keys($features, true));
    }

    protected function makePage(Gym $gym, string $slug, string $status = 'published', array $sections = [], array $attrs = []): CmsPage
    {
        return $this->inGym($gym, function () use ($slug, $status, $sections, $attrs) {
            $page = CmsPage::create(array_merge([
                'slug' => $slug,
                'title' => ['en' => ucfirst($slug), 'ar' => 'صفحة'],
                'type' => 'page',
                'status' => $status,
                'published_at' => $status === 'published' ? now()->subMinute() : null,
            ], $attrs));
            foreach ($sections as $i => [$type, $data]) {
                CmsSection::create(['page_id' => $page->id, 'type' => $type, 'order' => $i, 'is_visible' => true, 'data' => $data]);
            }

            return $page;
        });
    }

    protected function pub(string $uri, Gym $gym): string
    {
        return '/api/v1/public/'.$uri.(str_contains($uri, '?') ? '&' : '?').'gym='.$gym->slug;
    }
}
