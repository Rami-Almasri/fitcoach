<?php

namespace Tests\Feature\Comms;

use App\Jobs\SendAnnouncementJob;
use App\Models\Announcement;
use App\Models\NotificationPreference;
use App\Models\NotificationTemplate;
use App\Notifications\TemplatedNotification;
use App\Services\Notifications\NotificationService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class CommsNotificationTest extends TestCase
{
    use CommsHelpers;

    public function test_notification_center_list_filter_read_and_delete(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $other = $this->playerOf($gym);
        $this->platformTemplate('pr.created', 'in_app', ['title' => ['en' => 'New PR {{exercise_name}}'], 'action_url' => '/player/progress']);
        $this->platformTemplate('badge.earned');
        $svc = app(NotificationService::class);
        $svc->notify($player, 'pr.created', ['exercise_name' => 'Squat & Deadlift'], ['pr_id' => 5]);
        $svc->notify($player, 'badge.earned');
        $svc->notify($other, 'badge.earned');

        // Rows are really persisted in the database channel table.
        $this->assertDatabaseHas('notifications', ['notifiable_type' => 'user', 'notifiable_id' => $player->id, 'type' => 'pr.created']);
        $this->assertDatabaseCount('notifications', 3);

        $res = $this->actingAsUser($player)->getJson('/api/v1/notifications')->assertOk()
            ->assertJsonCount(2, 'data')->assertJsonPath('meta.unread_count', 2)
            ->assertJsonStructure(['data' => [['id', 'event', 'title', 'body', 'action_url', 'meta', 'read_at', 'created_at']]]);
        $pr = collect($res->json('data'))->firstWhere('event', 'pr.created');
        $this->assertSame('New PR Squat & Deadlift', $pr['title']); // not HTML-escaped in JSON
        $this->assertSame('/player/progress', $pr['action_url']);
        $this->assertSame(5, $pr['meta']['pr_id']);

        $this->actingAsUser($player)->getJson('/api/v1/notifications?type=badge.earned')->assertJsonCount(1, 'data');
        $this->actingAsUser($player)->postJson("/api/v1/notifications/{$pr['id']}/read")->assertOk();
        $this->actingAsUser($player)->getJson('/api/v1/notifications/unread-count')->assertJsonPath('data.count', 1);
        $this->actingAsUser($player)->getJson('/api/v1/notifications?unread=1')->assertJsonCount(1, 'data');

        // Cannot touch someone else's notification
        $this->actingAsUser($other)->postJson("/api/v1/notifications/{$pr['id']}/read")->assertStatus(404);
        $this->actingAsUser($other)->deleteJson("/api/v1/notifications/{$pr['id']}")->assertStatus(404);

        $this->actingAsUser($player)->postJson('/api/v1/notifications/read-all')->assertOk();
        $this->actingAsUser($player)->getJson('/api/v1/notifications/unread-count')->assertJsonPath('data.count', 0);
        $this->actingAsUser($player)->deleteJson("/api/v1/notifications/{$pr['id']}")->assertOk();
        $this->actingAsUser($player)->getJson('/api/v1/notifications')->assertJsonCount(1, 'data');
    }

    public function test_preferences_are_listed_and_honored(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $this->platformTemplate('badge.earned', 'in_app');
        $this->platformTemplate('badge.earned', 'mail');

        $prefs = $this->actingAsUser($player)->getJson('/api/v1/notifications/preferences')->assertOk();
        $badge = collect($prefs->json('data.events'))->firstWhere('event', 'badge.earned');
        $this->assertTrue(collect($badge['channels'])->firstWhere('channel', 'in_app')['available']);
        $this->assertFalse(collect($badge['channels'])->firstWhere('channel', 'push')['available']);
        $this->assertNull(collect($prefs->json('data.events'))->firstWhere('event', 'password.reset')); // not configurable

        $this->actingAsUser($player)->putJson('/api/v1/notifications/preferences', [
            'preferences' => [['event' => 'badge.earned', 'channel' => 'in_app', 'enabled' => false]],
        ])->assertOk();
        $this->actingAsUser($player)->putJson('/api/v1/notifications/preferences', [
            'preferences' => [['event' => 'nope', 'channel' => 'in_app', 'enabled' => false]],
        ])->assertStatus(422);

        Notification::fake();
        app(NotificationService::class)->notify($player, 'badge.earned', ['badge_name' => 'X']);
        Notification::assertSentTo($player, TemplatedNotification::class, fn ($n, $channels) => $channels === ['mail']);

        NotificationPreference::where('user_id', $player->id)->update(['enabled' => true]);
        Notification::fake();
        app(NotificationService::class)->notify($player, 'badge.earned');
        Notification::assertSentTo($player, TemplatedNotification::class, fn ($n, $channels) => $channels === ['database', 'mail']);
    }

    public function test_mail_is_branded_and_rtl_for_arabic(): void
    {
        $gym = $this->makeGym(['name' => 'Desert Gym']);
        $player = $this->playerOf($gym);
        $player->forceFill(['locale' => 'ar'])->save();
        $this->platformTemplate('badge.earned', 'mail', ['title' => ['en' => 'Badge', 'ar' => 'وسام {{badge_name}}'], 'body' => ['en' => 'x', 'ar' => 'مبروك']]);

        $notification = new TemplatedNotification('badge.earned', NotificationTemplate::withoutGymScope()->get()->keyBy('channel'), ['badge_name' => 'حديد'], [], $gym->id);
        $mail = $notification->toMail($player);
        $this->assertSame('وسام حديد', $mail->subject);
        $html = (string) $mail->render();
        $this->assertStringContainsString('dir="rtl"', $html);
        $this->assertStringContainsString('Desert Gym', $html);
    }

    public function test_welcome_notification_on_registered(): void
    {
        $gym = $this->makeGym();
        $this->platformTemplate('user.welcome', 'in_app', ['title' => ['en' => 'Welcome {{name}} to {{gym_name}}']]);
        $player = $this->playerOf($gym);

        event(new Registered($player));

        $n = $player->notifications()->first();
        $this->assertNotNull($n);
        $this->assertSame('Welcome '.$player->first_name.' to '.$gym->name, $n->data['title']);
    }

    public function test_template_admin_customize_validate_preview_reset(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $coach = $this->coachOf($gym);
        $platform = $this->platformTemplate('pr.created', 'in_app', ['title' => ['en' => 'PR {{exercise_name}}']]);

        $this->actingAsUser($coach)->getJson('/api/v1/admin/notification-templates')->assertStatus(403);
        $this->actingAsUser($admin)->getJson('/api/v1/admin/notification-templates')->assertOk()
            ->assertJsonPath('data.0.scope', 'platform')->assertJsonPath('data.0.editable', false);

        // Gym admin cannot edit platform default
        $this->actingAsUser($admin)->putJson("/api/v1/admin/notification-templates/{$platform->id}", ['title' => 'x'])->assertStatus(403);

        $copy = $this->actingAsUser($admin)->postJson("/api/v1/admin/notification-templates/{$platform->id}/customize")
            ->assertStatus(201)->assertJsonPath('data.scope', 'gym')->json('data.id');
        $this->actingAsUser($admin)->postJson("/api/v1/admin/notification-templates/{$platform->id}/customize")
            ->assertOk()->assertJsonPath('data.id', $copy);

        $this->actingAsUser($admin)->putJson("/api/v1/admin/notification-templates/{$copy}", ['title' => ['en' => 'Hi {{unknown_var}}']])
            ->assertStatus(422)->assertJsonStructure(['errors' => ['title']]);
        $this->actingAsUser($admin)->putJson("/api/v1/admin/notification-templates/{$copy}", ['title' => ['en' => 'Boom {{player_name}} {{exercise_name}}']])
            ->assertOk();

        $this->actingAsUser($admin)->getJson("/api/v1/admin/notification-templates/{$copy}/preview")
            ->assertOk()->assertJsonPath('data.title', 'Boom Jordan Reyes Bench Press');
        $this->actingAsUser($admin)->postJson('/api/v1/admin/notification-templates/preview', [
            'event' => 'announcement', 'title' => '{{title}}', 'body' => 'By {{author_name}}',
        ])->assertOk()->assertJsonPath('data.body', 'By Sara Haddad');
        $this->actingAsUser($admin)->postJson('/api/v1/admin/notification-templates/preview', [
            'event' => 'announcement', 'title' => '{{bogus}}', 'body' => 'x',
        ])->assertStatus(422);

        // Effective template for this gym is the override
        $player = $this->playerOf($gym);
        app(NotificationService::class)->notify($player, 'pr.created', ['player_name' => 'P', 'exercise_name' => 'E']);
        $this->assertSame('Boom P E', $player->notifications()->first()->data['title']);

        // Other gym is unaffected
        $other = $this->playerOf($this->makeGym());
        app(NotificationService::class)->notify($other, 'pr.created', ['exercise_name' => 'E']);
        $this->assertSame('PR E', $other->notifications()->first()->data['title']);

        // Other gym admin cannot see our override
        $otherAdmin = $this->adminOf($other->gym()->first());
        $this->actingAsUser($otherAdmin)->getJson("/api/v1/admin/notification-templates/{$copy}")->assertStatus(404);

        $this->actingAsUser($admin)->postJson("/api/v1/admin/notification-templates/{$copy}/reset")
            ->assertOk()->assertJsonPath('data.id', $platform->id);
        $this->assertDatabaseMissing('notification_templates', ['id' => $copy]);
    }

    public function test_announcement_send_job_targets_audience(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $coach = $this->coachOf($gym);
        $p1 = $this->playerOf($gym, $coach);
        $p2 = $this->playerOf($gym);
        $foreign = $this->playerOf($this->makeGym());
        $this->platformTemplate('announcement', 'in_app', ['title' => ['en' => '{{title}}'], 'body' => ['en' => '{{body}}']]);

        $this->actingAsUser($coach)->postJson('/api/v1/announcements', ['title' => 'x', 'body' => 'y', 'audience' => 'all'])->assertStatus(403);
        $this->actingAsUser($admin)->postJson('/api/v1/announcements', ['title' => 'x', 'audience' => 'role'])->assertStatus(422);

        $id = $this->actingAsUser($admin)->postJson('/api/v1/announcements', [
            'title' => 'Holiday hours', 'body' => 'Closed Friday', 'audience' => 'players',
        ])->assertStatus(201)->assertJsonPath('data.status', 'draft')->json('data.id');

        $this->actingAsUser($admin)->getJson("/api/v1/announcements/{$id}/recipients-count")->assertJsonPath('data.count', 2);
        $this->actingAsUser($admin)->postJson("/api/v1/announcements/{$id}/send")->assertStatus(202);
        $this->actingAsUser($admin)->postJson("/api/v1/announcements/{$id}/send")->assertStatus(422);
        $this->actingAsUser($admin)->getJson("/api/v1/announcements/{$id}")
            ->assertJsonPath('data.status', 'sent')->assertJsonPath('data.recipients_count', 2);

        $this->assertSame('Holiday hours', $p1->notifications()->first()->data['title']);
        $this->assertSame(1, $p2->notifications()->count());
        $this->assertSame(0, $coach->notifications()->count());
        $this->assertSame(0, $foreign->notifications()->count());
        $this->actingAsUser($admin)->putJson("/api/v1/announcements/{$id}", ['title' => 'z'])->assertStatus(422);
    }

    public function test_scheduled_announcements_are_dispatched_by_command(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $id = $this->actingAsUser($admin)->postJson('/api/v1/announcements', [
            'title' => 'Later', 'body' => 'b', 'audience' => 'all', 'scheduled_at' => now()->addHour()->toIso8601String(),
        ])->assertJsonPath('data.status', 'scheduled')->json('data.id');

        Queue::fake();
        $this->artisan('announcements:send-scheduled')->assertSuccessful();
        Queue::assertNothingPushed();

        Announcement::withoutGymScope()->whereKey($id)->update(['scheduled_at' => now()->subMinute()]);
        $this->artisan('announcements:send-scheduled')->assertSuccessful();
        Queue::assertPushed(SendAnnouncementJob::class, fn ($job) => $job->announcementId === $id && $job->gymId === $gym->id);
        $this->assertSame('sending', Announcement::withoutGymScope()->find($id)->status);
    }

    public function test_push_subscription_register_and_unregister(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $other = $this->playerOf($gym);

        $id = $this->actingAsUser($player)->postJson('/api/v1/push/subscriptions', [
            'type' => 'fcm', 'endpoint' => 'token-abc', 'device_name' => 'Pixel',
        ])->assertStatus(201)->assertJsonMissingPath('data.endpoint')->json('data.id');
        $this->actingAsUser($player)->postJson('/api/v1/push/subscriptions', ['type' => 'fcm', 'endpoint' => 'token-abc'])->assertOk();
        $this->actingAsUser($player)->postJson('/api/v1/push/subscriptions', ['type' => 'webpush', 'endpoint' => 'not-a-url'])->assertStatus(422);
        $this->actingAsUser($player)->getJson('/api/v1/push/subscriptions')->assertJsonCount(1, 'data');
        $this->actingAsUser($other)->deleteJson("/api/v1/push/subscriptions/{$id}")->assertStatus(404);

        // Push channel is wired when the gym enables push and a push template exists (log provider does not send).
        settings()->set('notifications.push_enabled', true, $gym->id);
        $this->platformTemplate('badge.earned', 'push');
        Notification::fake();
        app(NotificationService::class)->notify($player, 'badge.earned');
        Notification::assertSentTo($player, TemplatedNotification::class,
            fn ($n, $channels) => $channels === [\App\Notifications\Channels\PushChannel::class]);

        $this->actingAsUser($player)->deleteJson("/api/v1/push/subscriptions/{$id}")->assertOk();
        $this->assertDatabaseCount('push_subscriptions', 0);
    }
}
