<?php

namespace Tests\Feature\Cms;

use App\Models\AiDraft;
use App\Models\GymIntegration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CmsIntegrationsAiTest extends TestCase
{
    use CmsTestHelpers;

    public function test_integration_credentials_are_never_returned(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin);
        $secret = 'sk_test_SuperSecretValue123456';

        $this->getJson('/api/v1/admin/integrations')->assertOk()->assertJsonFragment(['key' => 'stripe'])->assertJsonFragment(['key' => 'anthropic']);

        $this->putJson('/api/v1/admin/integrations/stripe', ['is_enabled' => true, 'credentials' => ['secret_key' => $secret]])
            ->assertStatus(422)->assertJsonValidationErrors(['credentials.publishable_key']);
        $this->putJson('/api/v1/admin/integrations/stripe', ['credentials' => ['secret_key' => 'not-a-key']])
            ->assertStatus(422)->assertJsonValidationErrors(['credentials.secret_key']);
        $this->putJson('/api/v1/admin/integrations/stripe', ['credentials' => ['bogus' => 'x']])->assertStatus(422);

        $res = $this->putJson('/api/v1/admin/integrations/stripe', [
            'is_enabled' => true,
            'credentials' => ['secret_key' => $secret, 'publishable_key' => 'pk_test_abcdefgh12345678'],
        ])->assertOk();
        $res->assertJsonPath('data.has_credentials', true)
            ->assertJsonPath('data.credentials.secret_key.set', true)
            ->assertJsonPath('data.credentials.secret_key.last4', '3456')
            ->assertJsonPath('data.status', 'connected');

        $test = $this->postJson('/api/v1/admin/integrations/stripe/test')->assertOk()->assertJsonPath('data.ok', true)->assertJsonPath('data.live', false);
        $list = $this->getJson('/api/v1/admin/integrations')->assertOk();
        $show = $this->getJson('/api/v1/admin/integrations/stripe')->assertOk();
        foreach ([$res, $test, $list, $show] as $response) {
            $this->assertStringNotContainsString($secret, $response->getContent());
            $this->assertStringNotContainsString('SuperSecret', $response->getContent());
        }
        // Encrypted at rest.
        $raw = DB::table('gym_integrations')->where('gym_id', $gym->id)->where('key', 'stripe')->value('credentials');
        $this->assertStringNotContainsString($secret, $raw);
        $this->assertSame($secret, GymIntegration::withoutGymScope()->where('gym_id', $gym->id)->first()->credentials['secret_key']);

        $this->deleteJson('/api/v1/admin/integrations/stripe/credentials')->assertOk()->assertJsonPath('data.has_credentials', false);
        $this->getJson('/api/v1/admin/integrations/unknown-thing')->assertStatus(404);
        $this->actingAsUser($this->coachOf($gym))->getJson('/api/v1/admin/integrations')->assertStatus(403);
    }

    public function test_ai_draft_with_null_provider_fails_gracefully_and_is_never_applied(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);

        $this->actingAsUser($coach)->postJson('/api/v1/coach/ai/drafts', ['type' => 'player_insight', 'player_id' => $player->player->id])->assertStatus(403); // feature off

        $this->enable($gym, ['ai']);
        $res = $this->postJson('/api/v1/coach/ai/drafts', ['type' => 'player_insight', 'player_id' => $player->player->id, 'input' => ['focus' => 'adherence']])
            ->assertStatus(202);
        $id = $res->json('data.id');
        $this->getJson("/api/v1/coach/ai/drafts/{$id}")->assertOk()
            ->assertJsonPath('data.status', 'failed')
            ->assertJsonPath('data.output', null)
            ->assertJsonPath('data.applied', false);
        $this->assertStringContainsString('not configured', $this->getJson("/api/v1/coach/ai/drafts/{$id}")->json('data.error'));
        $this->postJson("/api/v1/coach/ai/drafts/{$id}/accept")->assertStatus(422);

        // Validation + player access.
        $this->postJson('/api/v1/coach/ai/drafts', ['type' => 'progress_summary'])->assertStatus(422)->assertJsonValidationErrors(['player_id']);
        $stranger = $this->playerOf($gym);
        $this->postJson('/api/v1/coach/ai/drafts', ['type' => 'progress_summary', 'player_id' => $stranger->player->id])->assertStatus(403);
        $this->actingAsUser($this->coachOf($gym))->getJson("/api/v1/coach/ai/drafts/{$id}")->assertStatus(404);
    }

    public function test_ai_draft_with_anthropic_provider_is_ready_and_accept_returns_payload_only(): void
    {
        $gym = $this->makeGym();
        $this->enable($gym, ['ai']);
        $coach = $this->coachOf($gym);
        $admin = $this->adminOf($gym);
        $player = $this->playerOf($gym, $coach);

        Http::fake(['api.anthropic.com/v1/messages' => Http::response([
            'id' => 'msg_1', 'type' => 'message', 'role' => 'assistant', 'model' => 'claude-sonnet-5',
            'content' => [['type' => 'text', 'text' => '{"name":"Upper A","goal":"hypertrophy","estimated_minutes":60,"warmup":[],"exercises":[{"name":"Bench press","sets":4,"reps":"6-8","rest_seconds":120,"notes":""}],"cooldown":[],"coach_notes":"Review loads"}']],
            'stop_reason' => 'end_turn', 'usage' => ['input_tokens' => 120, 'output_tokens' => 80],
        ])]);

        $this->actingAsUser($admin)->putJson('/api/v1/admin/integrations/anthropic', [
            'is_enabled' => true, 'credentials' => ['api_key' => 'sk-ant-api03-abcdefghijklmnopqrstuvwxyz'],
        ])->assertOk();

        $id = $this->actingAsUser($coach)->postJson('/api/v1/coach/ai/drafts', ['type' => 'workout_draft', 'player_id' => $player->player->id, 'input' => ['days_per_week' => 4]])
            ->assertStatus(202)->json('data.id');
        $draft = $this->getJson("/api/v1/coach/ai/drafts/{$id}")->assertOk();
        $draft->assertJsonPath('data.status', 'ready')->assertJsonPath('data.provider', 'anthropic')->assertJsonPath('data.tokens', 200)
            ->assertJsonPath('data.output.exercises.0.name', 'Bench press');

        Http::assertSent(fn ($request) => $request->hasHeader('x-api-key') && $request->hasHeader('anthropic-version')
            && $request['model'] === 'claude-sonnet-5' && ! str_contains(json_encode($request->data()), $player->email));

        $assignmentsBefore = DB::table('program_assignments')->count();
        $this->postJson("/api/v1/coach/ai/drafts/{$id}/accept")->assertOk()
            ->assertJsonPath('data.applied', false)->assertJsonPath('data.next_step', 'open_in_builder')
            ->assertJsonPath('data.payload.name', 'Upper A');
        $this->assertSame($assignmentsBefore, DB::table('program_assignments')->count());
        $this->assertSame('accepted', AiDraft::withoutGymScope()->find($id)->status);
    }
}
