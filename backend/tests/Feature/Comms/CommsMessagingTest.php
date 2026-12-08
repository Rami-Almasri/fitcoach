<?php

namespace Tests\Feature\Comms;

use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CommsMessagingTest extends TestCase
{
    use CommsHelpers;

    public function test_unauthenticated_gets_401(): void
    {
        $this->getJson('/api/v1/conversations')->assertStatus(401);
    }

    public function test_player_can_message_assigned_coach_and_direct_conversation_is_idempotent(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);

        $first = $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $coach->id])
            ->assertStatus(201)->assertJsonPath('data.type', 'direct');
        $id = $first->json('data.id');

        $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $coach->id])
            ->assertOk()->assertJsonPath('data.id', $id);
        // Same conversation from the other side.
        $this->actingAsUser($coach)->postJson('/api/v1/conversations', ['user_id' => $player->id])
            ->assertOk()->assertJsonPath('data.id', $id);

        $this->assertSame(1, Conversation::withoutGymScope()->count());
    }

    public function test_player_cannot_message_another_player_or_unassigned_coach_or_other_gym(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $otherCoach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $player2 = $this->playerOf($gym, $coach);
        $foreign = $this->coachOf($this->makeGym());

        $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $player2->id])->assertStatus(403);
        $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $otherCoach->id])->assertStatus(403);
        $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $foreign->id])->assertStatus(422);
        $this->actingAsUser($player)->postJson('/api/v1/conversations', [])->assertStatus(422);
    }

    public function test_coach_can_only_message_assigned_players(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $other = $this->coachOf($gym);
        $mine = $this->playerOf($gym, $coach);
        $notMine = $this->playerOf($gym, $other);

        $this->actingAsUser($coach)->postJson('/api/v1/conversations', ['user_id' => $mine->id])->assertStatus(201);
        $this->actingAsUser($coach)->postJson('/api/v1/conversations', ['user_id' => $notMine->id])->assertStatus(403);
        // staff among themselves
        $this->actingAsUser($coach)->postJson('/api/v1/conversations', ['user_id' => $other->id])->assertStatus(201);

        $contacts = $this->actingAsUser($coach)->getJson('/api/v1/messaging/contacts')->assertOk()->json('data.*.id');
        $this->assertContains($mine->id, $contacts);
        $this->assertContains($other->id, $contacts);
        $this->assertNotContains($notMine->id, $contacts);

        $playerContacts = $this->actingAsUser($mine)->getJson('/api/v1/messaging/contacts')->assertOk()->json('data.*.id');
        $this->assertContains($coach->id, $playerContacts);
        $this->assertNotContains($other->id, $playerContacts);
        $this->assertNotContains($notMine->id, $playerContacts);
    }

    public function test_other_gym_cannot_see_conversation(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $id = $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $coach->id])->json('data.id');

        $foreign = $this->coachOf($this->makeGym());
        $this->actingAsUser($foreign)->getJson("/api/v1/conversations/{$id}/messages")->assertStatus(404);
        $this->actingAsUser($foreign)->postJson("/api/v1/conversations/{$id}/messages", ['body' => 'hi'])->assertStatus(404);

        // Same gym, non participant
        $outsider = $this->coachOf($gym);
        $this->actingAsUser($outsider)->getJson("/api/v1/conversations/{$id}")->assertStatus(404);
    }

    public function test_send_messages_unread_counts_and_read_receipts(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $this->platformTemplate('message.received');
        $id = $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $coach->id])->json('data.id');

        $m1 = $this->actingAsUser($player)->postJson("/api/v1/conversations/{$id}/messages", ['body' => '<b>Hello</b> coach'])
            ->assertStatus(201)->assertJsonPath('data.body', '<b>Hello</b> coach')->assertJsonPath('data.is_mine', true)->json('data.id');
        $m2 = $this->actingAsUser($player)->postJson("/api/v1/conversations/{$id}/messages", ['body' => 'Second'])->json('data.id');

        $this->actingAsUser($player)->getJson('/api/v1/messages/unread-count')->assertJsonPath('data.count', 0);
        $this->actingAsUser($coach)->getJson('/api/v1/messages/unread-count')->assertJsonPath('data.count', 2);
        $this->actingAsUser($coach)->getJson('/api/v1/conversations')->assertOk()
            ->assertJsonPath('data.0.unread_count', 2)
            ->assertJsonPath('data.0.last_message.preview', 'Second')
            ->assertJsonPath('data.0.display_title', $player->name);

        // Throttled: only one message.received notification for 2 messages.
        $this->assertSame(1, $coach->notifications()->where('type', 'message.received')->count());

        $this->actingAsUser($coach)->postJson("/api/v1/conversations/{$id}/read", ['message_id' => $m1])
            ->assertOk()->assertJsonPath('data.unread_total', 1);
        $this->actingAsUser($coach)->postJson("/api/v1/conversations/{$id}/read", ['message_id' => $m2])
            ->assertJsonPath('data.unread_total', 0);
        // pointer never moves back
        $this->actingAsUser($coach)->postJson("/api/v1/conversations/{$id}/read", ['message_id' => $m1])
            ->assertJsonPath('data.last_read_message_id', $m2);
        $this->actingAsUser($coach)->postJson("/api/v1/conversations/{$id}/read", ['message_id' => 999999])->assertStatus(422);

        // Receipt visible to the player
        $parts = collect($this->actingAsUser($player)->getJson("/api/v1/conversations/{$id}")->json('data.participants'));
        $this->assertSame($m2, $parts->firstWhere('user_id', $coach->id)['last_read_message_id']);
    }

    public function test_cursor_pagination_edit_and_delete(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $id = $this->actingAsUser($coach)->postJson('/api/v1/conversations', ['user_id' => $player->id])->json('data.id');
        $ids = [];
        foreach (range(1, 5) as $i) {
            $ids[] = $this->actingAsUser($coach)->postJson("/api/v1/conversations/{$id}/messages", ['body' => "m{$i}"])->json('data.id');
        }

        $page = $this->actingAsUser($player)->getJson("/api/v1/conversations/{$id}/messages?limit=2")->assertOk();
        $this->assertSame([$ids[4], $ids[3]], $page->json('data.*.id'));
        $page->assertJsonPath('meta.has_more', true);
        $older = $this->actingAsUser($player)->getJson("/api/v1/conversations/{$id}/messages?limit=10&before_id={$ids[3]}");
        $this->assertSame([$ids[2], $ids[1], $ids[0]], $older->json('data.*.id'));
        $older->assertJsonPath('meta.has_more', false);
        $newer = $this->actingAsUser($player)->getJson("/api/v1/conversations/{$id}/messages?after_id={$ids[2]}");
        $this->assertSame([$ids[4], $ids[3]], $newer->json('data.*.id'));

        // Only the sender may edit/delete
        $this->actingAsUser($player)->putJson("/api/v1/messages/{$ids[0]}", ['body' => 'hack'])->assertStatus(403);
        $this->actingAsUser($coach)->putJson("/api/v1/messages/{$ids[0]}", ['body' => 'edited'])
            ->assertOk()->assertJsonPath('data.body', 'edited');
        $this->assertNotNull(Message::withoutGymScope()->find($ids[0])->edited_at);
        $this->actingAsUser($coach)->deleteJson("/api/v1/messages/{$ids[1]}")->assertOk();
        $list = collect($this->actingAsUser($player)->getJson("/api/v1/conversations/{$id}/messages")->json('data'));
        $deleted = $list->firstWhere('id', $ids[1]);
        $this->assertTrue($deleted['is_deleted']);
        $this->assertNull($deleted['body']);
    }

    public function test_attachments_mime_validation_and_signed_urls(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $id = $this->actingAsUser($player)->postJson('/api/v1/conversations', ['user_id' => $coach->id])->json('data.id');

        $this->actingAsUser($player)->post("/api/v1/conversations/{$id}/messages", [
            'attachments' => [UploadedFile::fake()->create('evil.php', 10, 'application/x-php')],
        ])->assertStatus(422)->assertJsonStructure(['errors' => ['attachments.0']]);

        $this->actingAsUser($player)->post("/api/v1/conversations/{$id}/messages", [
            'attachments' => array_fill(0, 6, UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')),
        ])->assertStatus(422);

        $res = $this->actingAsUser($player)->post("/api/v1/conversations/{$id}/messages", [
            'body' => 'my food log',
            'attachments' => [UploadedFile::fake()->create('report.pdf', 20, 'application/pdf')],
        ])->assertStatus(201)->assertJsonPath('data.type', 'file');
        $url = $res->json('data.attachments.0.url');
        $this->assertStringContainsString('signature=', $url);
        $this->assertTrue($res->json('data.attachments.0.media_id') > 0);
        $this->assertDatabaseHas('media', ['id' => $res->json('data.attachments.0.media_id'), 'is_private' => true]);
    }

    public function test_group_conversations_are_staff_only(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $coach2 = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $other = $this->playerOf($gym, $coach2);

        $this->actingAsUser($player)->postJson('/api/v1/conversations/group', ['title' => 'x', 'user_ids' => [$coach->id]])->assertStatus(403);
        $this->actingAsUser($coach)->postJson('/api/v1/conversations/group', ['title' => 'Team', 'user_ids' => [$coach2->id, $other->id]])->assertStatus(422);
        $this->actingAsUser($coach)->postJson('/api/v1/conversations/group', ['title' => 'Team', 'user_ids' => [$coach2->id, $player->id]])
            ->assertStatus(201)->assertJsonPath('data.type', 'group')->assertJsonPath('data.is_admin', true)
            ->assertJsonCount(3, 'data.participants');
    }

    public function test_messaging_feature_disabled_returns_403(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        features()->setForGym($gym->id, ['messaging' => false]);
        $this->actingAsUser($coach)->getJson('/api/v1/conversations')->assertStatus(403);
    }
}
