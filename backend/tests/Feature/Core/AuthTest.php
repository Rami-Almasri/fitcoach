<?php

namespace Tests\Feature\Core;

use App\Models\Coach;
use App\Models\Player;
use App\Support\Tenancy\TenantContext;
use Tests\TestCase;

class AuthTest extends TestCase
{
    public function test_user_can_login_and_receives_permission_payload(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);

        $res = $this->postJson('/api/v1/auth/login', ['email' => $coach->email, 'password' => 'password']);

        $res->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.portals', ['coach'])
            ->assertJsonPath('data.user.gym.id', $gym->id);
        $this->assertContains('players.view', $res->json('data.user.permissions'));
        $this->assertNotEmpty($res->json('data.token'));
    }

    public function test_invalid_credentials_return_422(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);

        $this->postJson('/api/v1/auth/login', ['email' => $coach->email, 'password' => 'wrong'])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['errors' => ['email']]);
    }

    public function test_suspended_gym_users_cannot_login(): void
    {
        $gym = $this->makeGym(['status' => 'suspended']);
        $coach = $this->coachOf($gym);

        $this->postJson('/api/v1/auth/login', ['email' => $coach->email, 'password' => 'password'])->assertStatus(422);
    }

    public function test_unauthenticated_requests_get_401_json(): void
    {
        $this->getJson('/api/v1/auth/me')->assertStatus(401)->assertJsonPath('success', false);
    }

    public function test_token_is_revoked_on_logout(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $token = $this->postJson('/api/v1/auth/login', ['email' => $player->email, 'password' => 'password'])->json('data.token');

        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_change_password_requires_current_password(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $token = $this->postJson('/api/v1/auth/login', ['email' => $player->email, 'password' => 'password'])->json('data.token');

        $this->withToken($token)->putJson('/api/v1/auth/password', [
            'current_password' => 'nope', 'password' => 'NewPass123', 'password_confirmation' => 'NewPass123',
        ])->assertStatus(422);

        $this->withToken($token)->putJson('/api/v1/auth/password', [
            'current_password' => 'password', 'password' => 'NewPass123', 'password_confirmation' => 'NewPass123',
        ])->assertOk();
    }

    public function test_registration_creates_player_in_gym(): void
    {
        $gym = $this->makeGym();

        $this->postJson('/api/v1/auth/register', [
            'gym' => $gym->slug, 'first_name' => 'New', 'last_name' => 'Member', 'email' => 'new@member.test',
            'password' => 'Secret123', 'password_confirmation' => 'Secret123', 'accept_terms' => true,
        ])->assertCreated()->assertJsonPath('data.user.portals', ['player']);

        app(TenantContext::class)->set($gym->id);
        $this->assertSame(1, Player::count());
    }

    public function test_tenant_scope_isolates_gyms(): void
    {
        $gymA = $this->makeGym();
        $gymB = $this->makeGym();
        $this->coachOf($gymA);
        $this->coachOf($gymB);

        $tenant = app(TenantContext::class);
        $tenant->set($gymA->id);
        $this->assertSame(1, Coach::count());
        $this->assertTrue(Coach::all()->every(fn ($c) => $c->gym_id === $gymA->id));

        $tenant->clear();
        $this->assertSame(0, Coach::count(), 'No tenant set must fail closed');
    }

    public function test_bootstrap_is_public(): void
    {
        $gym = $this->makeGym();
        $this->getJson('/api/v1/public/bootstrap?gym='.$gym->slug)
            ->assertOk()
            ->assertJsonPath('data.gym.slug', $gym->slug)
            ->assertJsonStructure(['data' => ['locales', 'features', 'gym' => ['branding']]]);
    }
}
