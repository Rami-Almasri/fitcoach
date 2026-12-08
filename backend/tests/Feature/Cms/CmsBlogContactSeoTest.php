<?php

namespace Tests\Feature\Cms;

use App\Models\BlogPost;
use App\Models\Coach;
use App\Models\ContactMessage;
use Tests\TestCase;

class CmsBlogContactSeoTest extends TestCase
{
    use CmsTestHelpers;

    public function test_blog_crud_scheduling_and_public_listing(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin);
        $cat = $this->postJson('/api/v1/admin/cms/blog-categories', ['name' => 'Training', 'slug' => 'training'])->assertCreated()->json('data.id');
        $tag = $this->postJson('/api/v1/admin/cms/blog-tags', ['name' => 'Strength', 'slug' => 'strength'])->assertCreated()->json('data.id');

        $post = $this->postJson('/api/v1/admin/cms/blog/posts', [
            'title' => ['en' => 'Live post', 'ar' => 'منشور'], 'slug' => 'live-post', 'category_id' => $cat, 'tag_ids' => [$tag],
            'excerpt' => 'Short', 'content' => ['en' => '<p>'.str_repeat('word ', 450).'</p>'], 'status' => 'published',
        ])->assertCreated();
        $post->assertJsonPath('data.reading_minutes', 3);
        $this->assertStringNotContainsString('<p>', BlogPost::withoutGymScope()->find($post->json('data.id'))->getTranslation('content', 'en'));

        $this->postJson('/api/v1/admin/cms/blog/posts', ['title' => 'Future', 'slug' => 'future', 'status' => 'scheduled'])
            ->assertStatus(422)->assertJsonValidationErrors(['published_at']);
        $scheduled = $this->postJson('/api/v1/admin/cms/blog/posts', ['title' => 'Future', 'slug' => 'future', 'status' => 'scheduled', 'published_at' => now()->addDay()->toIso8601String()])
            ->assertCreated()->json('data.id');
        $this->postJson('/api/v1/admin/cms/blog/posts', ['title' => 'Draft', 'slug' => 'draft-post'])->assertCreated()->assertJsonPath('data.status', 'draft');

        $this->getJson($this->pub('blog/posts', $gym))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.slug', 'live-post');
        $this->getJson($this->pub('blog/posts/future', $gym))->assertStatus(404);

        // Scheduled time passes → visible without any job (query-time publish).
        BlogPost::withoutGymScope()->whereKey($scheduled)->update(['published_at' => now()->subMinute()]);
        $this->getJson($this->pub('blog/posts', $gym))->assertJsonCount(2, 'data');
        $this->getJson($this->pub('blog/posts?category=training', $gym))->assertJsonCount(1, 'data');
        $this->getJson($this->pub('blog/posts?tag=strength', $gym))->assertJsonCount(1, 'data');
        $this->getJson($this->pub('blog/posts?search=Future', $gym))->assertJsonCount(1, 'data');

        $detail = $this->getJson($this->pub('blog/posts/live-post', $gym))->assertOk();
        $detail->assertJsonPath('data.content_format', 'markdown')->assertJsonPath('data.seo.schema.@type', 'Article')
            ->assertJsonPath('data.related.0.slug', 'future')->assertJsonPath('data.views_count', 1);

        $other = $this->makeGym();
        $this->getJson($this->pub('blog/posts/live-post', $other))->assertStatus(404);
    }

    public function test_contact_form_honeypot_throttle_and_inbox(): void
    {
        $gym = $this->makeGym();
        $payload = ['name' => 'Sam', 'email' => 'sam@example.com', 'subject' => 'Hi', 'message' => 'I would like to <b>join</b> the gym please.'];

        $this->postJson($this->pub('contact', $gym), $payload + ['website' => 'http://spam'])->assertCreated();
        $this->assertSame(0, ContactMessage::withoutGymScope()->count());

        $this->postJson($this->pub('contact', $gym), ['name' => 'x'])->assertStatus(422);
        $this->postJson($this->pub('contact', $gym), $payload)->assertCreated();
        $msg = ContactMessage::withoutGymScope()->first();
        $this->assertSame($gym->id, $msg->gym_id);
        $this->assertStringNotContainsString('<b>', $msg->message);

        for ($i = 0; $i < 3; $i++) {
            $this->postJson($this->pub('contact', $gym), $payload);
        }
        $this->postJson($this->pub('contact', $gym), $payload)->assertStatus(429);

        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin)->getJson('/api/v1/admin/cms/messages')->assertOk()->assertJsonPath('meta.unread', 3);
        $this->getJson("/api/v1/admin/cms/messages/{$msg->id}")->assertOk()->assertJsonPath('data.status', 'read');
        $this->patchJson("/api/v1/admin/cms/messages/{$msg->id}", ['status' => 'archived'])->assertOk()->assertJsonPath('data.status', 'archived');

        $otherAdmin = $this->adminOf($this->makeGym());
        $this->actingAsUser($otherAdmin)->getJson("/api/v1/admin/cms/messages/{$msg->id}")->assertStatus(404);
    }

    public function test_sitemap_lists_only_published_content_and_robots(): void
    {
        $gym = $this->makeGym();
        $this->makePage($gym, 'about');
        $this->makePage($gym, 'draft-page', 'draft');
        $this->inGym($gym, function () {
            BlogPost::create(['slug' => 'public-post', 'title' => 'P', 'status' => 'published', 'published_at' => now()->subDay()]);
            BlogPost::create(['slug' => 'later-post', 'title' => 'L', 'status' => 'scheduled', 'published_at' => now()->addDay()]);
        });
        $coachUser = $this->coachOf($gym);
        Coach::withoutGymScope()->whereKey($coachUser->coach->id)->update(['slug' => 'pub-coach', 'is_public' => true]);

        $res = $this->get($this->pub('seo/sitemap.xml', $gym))->assertOk();
        $this->assertStringContainsString('application/xml', $res->headers->get('Content-Type'));
        $xml = simplexml_load_string($res->getContent());
        $this->assertNotFalse($xml);
        $locs = '';
        foreach ($xml->url as $url) {
            $locs .= ((string) $url->loc)."\n";
        }
        $this->assertStringContainsString('/about', $locs);
        $this->assertStringContainsString('/blog/public-post', $locs);
        $this->assertStringContainsString('/coaches/pub-coach', $locs);
        $this->assertStringNotContainsString('draft-page', $locs);
        $this->assertStringNotContainsString('later-post', $locs);

        $robots = $this->get($this->pub('seo/robots.txt', $gym))->assertOk()->getContent();
        $this->assertStringContainsString('Disallow: /admin', $robots);
        $this->assertStringContainsString('Sitemap:', $robots);

        settings()->set('seo.indexing_enabled', false, $gym->id);
        $this->assertStringContainsString('Disallow: /', $this->get($this->pub('seo/robots.txt', $gym))->getContent());
        $this->assertCount(0, simplexml_load_string($this->get($this->pub('seo/sitemap.xml', $gym))->getContent())->url);
    }

    public function test_public_coach_profile_hides_contact_unless_opted_in(): void
    {
        $gym = $this->makeGym();
        $coachUser = $this->coachOf($gym);
        $coach = $coachUser->coach;
        Coach::withoutGymScope()->whereKey($coach->id)->update(['slug' => 'alex', 'is_public' => true, 'availability' => json_encode(['mon' => [['09:00', '12:00']]])]);
        $hidden = $this->coachOf($gym);
        Coach::withoutGymScope()->whereKey($hidden->coach->id)->update(['is_public' => false, 'slug' => 'hidden']);

        $this->getJson($this->pub('coaches', $gym))->assertOk()->assertJsonCount(1, 'data');
        $res = $this->getJson($this->pub('coaches/alex', $gym))->assertOk();
        $res->assertJsonPath('data.contact', null)->assertJsonPath('data.seo.schema.@type', 'Person')
            ->assertJsonPath('data.booking.available_days', ['mon']);
        $this->assertStringNotContainsString($coachUser->email, $res->getContent());
        $this->getJson($this->pub('coaches/hidden', $gym))->assertStatus(404);

        $this->actingAsUser($coachUser)->putJson('/api/v1/coach/public-profile', ['show_contact' => true, 'headline' => ['en' => 'Strength coach']])
            ->assertOk()->assertJsonPath('data.show_contact', true);
        $this->getJson($this->pub('coaches/alex', $gym))
            ->assertJsonPath('data.contact.email', $coachUser->email)
            ->assertJsonPath('data.headline', 'Strength coach');
    }
}
