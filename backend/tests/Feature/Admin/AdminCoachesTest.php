<?php

namespace Tests\Feature\Admin;

use App\Models\Coach;
use App\Models\Player;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminCoachesTest extends TestCase
{
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'first_name' => 'Sam',
            'last_name' => 'Lift',
            'email' => 'sam@coach.test',
            'phone' => '+15550001',
            'bio' => ['en' => 'Strong coach', 'ar' => 'مدرب قوي'],
            'specialization' => 'Powerlifting',
            'certifications' => [['name' => 'CSCS', 'issuer' => 'NSCA', 'year' => 2019]],
            'years_experience' => 7,
            'hire_date' => '2024-01-15',
            'is_public' => true,
            'accepts_new_clients' => true,
            'max_clients' => 20,
            'social_links' => ['instagram' => 'https://instagram.com/sam'],
            'availability' => ['mon' => [['09:00', '12:00'], ['14:00', '18:00']]],
        ], $overrides);
    }

    public function test_admin_creates_coach_with_invitation_and_default_role(): void
    {
        Notification::fake();
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));

        $res = $this->postJson('/api/v1/admin/coaches', $this->payload())->assertCreated()
            ->assertJsonPath('data.email', 'sam@coach.test')
            ->assertJsonPath('data.name', 'Sam Lift')
            ->assertJsonPath('data.translations.bio.ar', 'مدرب قوي')
            ->assertJsonPath('data.certifications.0.name', 'CSCS')
            ->assertJsonPath('data.roles.0.name', 'Coach')
            ->assertJsonPath('data.stats.assigned_players', 0);

        $user = User::where('email', 'sam@coach.test')->first();
        $this->assertSame($gym->id, $user->gym_id);
        Notification::assertSentTo($user, \Illuminate\Auth\Notifications\ResetPassword::class);
        $this->assertNotNull($res->json('data.slug'));
    }

    public function test_coach_validation(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $existing = $this->coachOf($gym);
        $foreignRole = Role::where('gym_id', $other->id)->first();
        $this->actingAsUser($this->adminOf($gym));

        $this->postJson('/api/v1/admin/coaches', $this->payload([
            'email' => $existing->email,
            'certifications' => [['issuer' => 'x', 'year' => 1800]],
            'availability' => ['mon' => [['12:00', '09:00']], 'xyz' => []],
            'role_id' => $foreignRole->id,
        ]))->assertStatus(422)->assertJsonValidationErrors([
            'email', 'certifications.0.name', 'certifications.0.year', 'availability', 'role_id',
        ]);

        $this->postJson('/api/v1/admin/coaches', $this->payload(['availability' => ['mon' => [['09:00', '12:00'], ['11:00', '13:00']]]]))
            ->assertStatus(422)->assertJsonValidationErrors(['availability.mon']);
    }

    public function test_list_search_filter_sort_and_cross_tenant_404(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $c1 = $this->coachOf($gym);
        $c2 = $this->coachOf($gym);
        $c2->coach->update(['status' => 'suspended']);
        $foreign = $this->coachOf($other);
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson('/api/v1/admin/coaches')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/v1/admin/coaches?filter[status]=suspended')->assertOk()->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $c2->coach->id);
        $this->getJson('/api/v1/admin/coaches?search='.urlencode($c1->email))->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/admin/coaches?sort=name')->assertOk();

        $this->getJson("/api/v1/admin/coaches/{$foreign->coach->id}")->assertStatus(404);
        $this->putJson("/api/v1/admin/coaches/{$foreign->coach->id}", ['first_name' => 'X'])->assertStatus(404);
    }

    public function test_update_suspend_activate(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $this->actingAsUser($this->adminOf($gym));
        $id = $coach->coach->id;

        $this->putJson("/api/v1/admin/coaches/{$id}", ['first_name' => 'Renamed', 'max_clients' => 5, 'bio' => 'Plain bio'])
            ->assertOk()->assertJsonPath('data.first_name', 'Renamed')->assertJsonPath('data.max_clients', 5);

        $coach->createToken('t');
        $this->postJson("/api/v1/admin/coaches/{$id}/suspend")->assertOk()->assertJsonPath('data.status', 'suspended')
            ->assertJsonPath('data.user_status', 'suspended');
        $this->assertSame(0, $coach->tokens()->count());

        $this->postJson("/api/v1/admin/coaches/{$id}/activate")->assertOk()->assertJsonPath('data.user_status', 'active');
    }

    public function test_delete_keeps_players_unassigned_and_restore(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $this->actingAsUser($this->adminOf($gym));
        $id = $coach->coach->id;

        $this->getJson("/api/v1/admin/coaches/{$id}")->assertOk()->assertJsonPath('data.stats.assigned_players', 1);
        $this->getJson("/api/v1/admin/coaches/{$id}/players")->assertOk()->assertJsonPath('meta.total', 1);

        $this->deleteJson("/api/v1/admin/coaches/{$id}")->assertOk();
        $this->assertSoftDeleted('coaches', ['id' => $id]);
        $this->assertDatabaseHas('players', ['id' => $player->player->id, 'coach_id' => null, 'deleted_at' => null]);

        $this->postJson("/api/v1/admin/coaches/{$id}/restore")->assertOk()->assertJsonPath('data.status', 'active');
    }

    public function test_coach_and_receptionist_permissions(): void
    {
        $gym = $this->makeGym();
        $receptionist = $this->userWithRole($gym, 'Receptionist');
        $this->actingAsUser($receptionist);

        $this->getJson('/api/v1/admin/coaches')->assertOk();
        $this->postJson('/api/v1/admin/coaches', $this->payload())->assertStatus(403);
    }

    public function test_role_assignment_cannot_escalate(): void
    {
        $gym = $this->makeGym();
        $manager = $this->userWithRole($gym, 'Gym Manager');
        $ownerRole = Role::where('gym_id', $gym->id)->where('name', 'Gym Owner')->first();
        $this->actingAsUser($manager);

        // Gym Owner role holds roles.manage / settings.manage which a manager lacks.
        $this->postJson('/api/v1/admin/coaches', $this->payload(['role_id' => $ownerRole->id]))->assertStatus(403);
        $this->assertFalse(User::where('email', 'sam@coach.test')->exists());
    }
}
