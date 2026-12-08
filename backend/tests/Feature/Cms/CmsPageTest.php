<?php

namespace Tests\Feature\Cms;

use App\Models\CmsPage;
use Tests\TestCase;

class CmsPageTest extends TestCase
{
    use CmsTestHelpers;

    private function validPayload(array $overrides = []): array
    {
        return array_merge([
            'title' => ['en' => 'Landing', 'ar' => 'هبوط'],
            'slug' => 'landing',
            'type' => 'landing',
            'status' => 'draft',
            'show_in_nav' => true,
            'seo' => ['title' => ['en' => 'Landing SEO'], 'noindex' => false],
            'sections' => [
                ['type' => 'hero', 'data' => ['heading' => ['en' => '<b>Big</b> <script>alert(1)</script>title', 'ar' => 'عنوان'], 'cta_label' => 'Join', 'cta_url' => '/register']],
                ['type' => 'text', 'data' => ['body' => "## Hello\n<img src=x onerror=alert(1)>Safe [link](javascript:alert(1))"]],
                ['type' => 'features', 'data' => ['items' => [['icon' => 'bolt', 'title' => 'Fast', 'text' => 'Very']]]],
                ['type' => 'faq', 'data' => ['heading' => 'FAQ']],
            ],
        ], $overrides);
    }

    public function test_admin_creates_page_with_sections_and_html_is_stripped(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);

        $res = $this->actingAsUser($admin)->postJson('/api/v1/admin/cms/pages', $this->validPayload())->assertCreated();

        $res->assertJsonPath('data.slug', 'landing')
            ->assertJsonPath('data.sections.0.data.heading.en', 'Big alert(1)title')
            ->assertJsonPath('data.sections.0.data.cta_label.en', 'Join');
        $body = $res->json('data.sections.1.data.body.en');
        $this->assertStringNotContainsString('<', $body);
        $this->assertStringNotContainsString('javascript:', $body);
        $this->assertCount(4, $res->json('data.sections'));
    }

    public function test_section_schema_is_validated_per_type(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin);

        $cases = [
            [['type' => 'hero', 'data' => ['subheading' => 'no heading']], 'sections.0.data.heading'],
            [['type' => 'hero', 'data' => ['heading' => 'x', 'cta_url' => 'javascript:alert(1)']], 'sections.0.data.cta_url'],
            [['type' => 'hero', 'data' => ['heading' => 'x', 'unknown' => 1]], 'sections.0.data.unknown'],
            [['type' => 'testimonials', 'data' => ['items' => [['name' => 'A', 'quote' => 'q', 'rating' => 9]]]], 'sections.0.data.items.0.rating'],
            [['type' => 'features', 'data' => ['items' => array_fill(0, 13, ['title' => 't'])]], 'sections.0.data.items'],
            [['type' => 'pricing', 'data' => ['mode' => 'selected']], 'sections.0.data.plan_ids'],
            [['type' => 'video', 'data' => ['video_url' => 'https://evil.example/video']], 'sections.0.data.video_url'],
            [['type' => 'image', 'data' => ['media_id' => 999999]], 'sections.0.data.media_id'],
            [['type' => 'nope', 'data' => []], 'sections.0.type'],
        ];
        foreach ($cases as $i => [$section, $errorKey]) {
            $this->postJson('/api/v1/admin/cms/pages', $this->validPayload(['slug' => 'p-'.$i, 'sections' => [$section]]))
                ->assertStatus(422)->assertJsonValidationErrors([$errorKey]);
        }
        $this->assertSame(0, CmsPage::withoutGymScope()->where('gym_id', $gym->id)->count());
    }

    public function test_update_replaces_sections_reorder_duplicate_and_delete(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin);
        $id = $this->postJson('/api/v1/admin/cms/pages', $this->validPayload())->json('data.id');
        $sections = $this->getJson("/api/v1/admin/cms/pages/{$id}")->assertOk()->json('data.sections');

        $this->putJson("/api/v1/admin/cms/pages/{$id}", ['sections' => [
            ['id' => $sections[1]['id'], 'type' => 'text', 'data' => ['body' => 'Updated']],
            ['type' => 'cta', 'data' => ['heading' => 'Go', 'button_label' => 'Now', 'button_url' => 'https://example.com']],
        ]])->assertOk()->assertJsonCount(2, 'data.sections')->assertJsonPath('data.sections.0.id', $sections[1]['id']);

        $ids = collect($this->getJson("/api/v1/admin/cms/pages/{$id}")->json('data.sections'))->pluck('id')->reverse()->values()->all();
        $this->postJson("/api/v1/admin/cms/pages/{$id}/sections/reorder", ['ids' => $ids])->assertOk()
            ->assertJsonPath('data.sections.0.type', 'cta');

        $copy = $this->postJson("/api/v1/admin/cms/pages/{$id}/duplicate")->assertCreated();
        $copy->assertJsonPath('data.slug', 'landing-copy')->assertJsonPath('data.status', 'draft')->assertJsonCount(2, 'data.sections');

        $this->getJson('/api/v1/admin/cms/section-types')->assertOk()->assertJsonFragment(['type' => 'hero']);
        $this->deleteJson("/api/v1/admin/cms/pages/{$id}")->assertOk();
        $this->postJson("/api/v1/admin/cms/pages/{$id}/restore")->assertOk();
    }

    public function test_permissions_and_auth(): void
    {
        $gym = $this->makeGym();
        $this->postJson('/api/v1/admin/cms/pages', $this->validPayload())->assertStatus(401);
        $this->actingAsUser($this->coachOf($gym))->getJson('/api/v1/admin/cms/pages')->assertStatus(403);
    }

    public function test_public_page_visibility_preview_and_tenant_isolation(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $this->makePage($gym, 'about', 'published', [['hero', ['heading' => ['en' => 'Welcome', 'ar' => 'أهلاً']]], ['faq', ['heading' => ['en' => 'Q']]]]);
        $draft = $this->makePage($gym, 'secret', 'draft', [['text', ['body' => ['en' => 'Hidden']]]]);
        $this->makePage($other, 'other-only');

        $this->getJson($this->pub('pages/about', $gym))->assertOk()
            ->assertJsonPath('data.sections.0.data.heading', 'Welcome')
            ->assertJsonPath('data.sections.1.data.faqs', [])
            ->assertJsonStructure(['data' => ['seo' => ['title', 'description', 'canonical', 'robots', 'og' => ['title', 'image'], 'schema']]]);
        $this->withHeader('Accept-Language', 'ar')->getJson($this->pub('pages/about', $gym))->assertJsonPath('data.sections.0.data.heading', 'أهلاً');

        $this->getJson($this->pub('pages/secret', $gym))->assertStatus(404);
        $this->getJson($this->pub('pages/other-only', $gym))->assertStatus(404);
        $this->getJson($this->pub('pages/other-only', $other))->assertOk();
        $this->getJson('/api/v1/public/pages/about')->assertStatus(404);
        $this->getJson('/api/v1/public/pages/about?gym=does-not-exist')->assertStatus(404);

        $admin = $this->adminOf($gym);
        $token = $this->actingAsUser($admin)->getJson("/api/v1/admin/cms/pages/{$draft->id}/preview")->assertOk()->json('data.token');
        $this->getJson($this->pub('pages/secret?preview_token='.$token, $gym))->assertOk()->assertJsonPath('data.preview', true);
        $this->getJson($this->pub('pages/secret?preview_token=wrong', $gym))->assertStatus(404);
    }

    public function test_navigation_and_faqs(): void
    {
        $gym = $this->makeGym();
        $this->makePage($gym, 'home', 'published', [], ['type' => 'home', 'show_in_nav' => true, 'nav_location' => 'header']);
        $this->makePage($gym, 'contact', 'published', [], ['show_in_nav' => true, 'nav_location' => 'both', 'nav_order' => 2]);
        $this->makePage($gym, 'hidden-draft', 'draft', [], ['show_in_nav' => true]);
        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin);
        $cat = $this->postJson('/api/v1/admin/cms/faq-categories', ['name' => ['en' => 'General'], 'slug' => 'general'])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/admin/cms/faqs', ['category_id' => $cat, 'question' => 'Q1?', 'answer' => 'A1'])->assertCreated();
        $this->postJson('/api/v1/admin/cms/faqs', ['question' => 'Draft?', 'answer' => 'x', 'status' => 'draft'])->assertCreated();

        $nav = $this->getJson($this->pub('navigation', $gym))->assertOk();
        $this->assertSame(['home', 'contact'], collect($nav->json('data.header'))->pluck('slug')->all());
        $this->assertSame(['contact'], collect($nav->json('data.footer'))->pluck('slug')->all());

        $faqs = $this->getJson($this->pub('faqs', $gym))->assertOk();
        $faqs->assertJsonCount(1, 'data.groups')->assertJsonPath('data.groups.0.items.0.question', 'Q1?')
            ->assertJsonPath('data.seo.schema.@type', 'FAQPage');
    }
}
