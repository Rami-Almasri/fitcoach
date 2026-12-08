<?php

namespace Tests\Feature\Admin;

use App\Models\AuditLog;
use App\Models\Role;
use Tests\TestCase;

class AdminRolesUsersTest extends TestCase
{
    public function test_owner_manages_roles_and_changes_are_audited(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson('/api/v1/admin/roles')->assertOk()->assertJsonPath('meta.total', 7);
        $groups = $this->getJson('/api/v1/admin/permissions')->assertOk()->json('data');
        $this->assertNotEmpty($groups);
        $flat = collect($groups)->flatMap(fn ($g) => $g['permissions'])->keyBy('name');
        $this->assertFalse($flat['gyms.create']['grantable']);
        $this->assertTrue($flat['players.view']['grantable']);

        $id = $this->postJson('/api/v1/admin/roles', ['name' => 'Front Desk', 'permissions' => ['portal.admin', 'players.view']])
            ->assertCreated()->assertJsonPath('data.permissions', ['players.view', 'portal.admin'])->json('data.id');

        $this->postJson('/api/v1/admin/roles', ['name' => 'Front Desk'])->assertStatus(422)->assertJsonValidationErrors(['name']);
        $this->postJson('/api/v1/admin/roles', ['name' => 'Bad', 'permissions' => ['not.a.permission']])->assertStatus(422);

        $this->putJson("/api/v1/admin/roles/{$id}", ['permissions' => ['portal.admin', 'players.view', 'players.create']])->assertOk();
        $dup = $this->postJson("/api/v1/admin/roles/{$id}/duplicate")->assertCreated()->assertJsonPath('data.name', 'Front Desk (copy)');

        $this->assertTrue(AuditLog::where('action', 'role.created')->exists());
        $this->assertTrue(AuditLog::where('action', 'role.updated')->exists());

        $this->deleteJson("/api/v1/admin/roles/{$dup->json('data.id')}")->assertOk();
    }

    public function test_locked_roles_and_roles_in_use(): void
    {
        $gym = $this->makeGym();
        $this->actingAsUser($this->adminOf($gym));
        $coachRole = Role::where('gym_id', $gym->id)->where('name', 'Coach')->first();

        $this->putJson("/api/v1/admin/roles/{$coachRole->id}", ['name' => 'Trainer'])->assertStatus(422);
        $this->deleteJson("/api/v1/admin/roles/{$coachRole->id}")->assertStatus(422);

        $assistant = Role::where('gym_id', $gym->id)->where('name', 'Assistant Coach')->first();
        $user = $this->userWithRole($gym, 'Assistant Coach');
        $this->deleteJson("/api/v1/admin/roles/{$assistant->id}")->assertStatus(422)->assertJsonValidationErrors(['reassign_to']);
        $this->deleteJson("/api/v1/admin/roles/{$assistant->id}", ['reassign_to' => $coachRole->id])->assertOk();
        $this->assertDatabaseHas('model_has_roles', ['model_id' => $user->id, 'role_id' => $coachRole->id]);
    }

    public function test_privilege_escalation_is_prevented(): void
    {
        $gym = $this->makeGym();
        $owner = $this->adminOf($gym);
        $this->actingAsUser($owner);

        // Platform-only permission.
        $this->postJson('/api/v1/admin/roles', ['name' => 'Evil', 'permissions' => ['gyms.create']])->assertStatus(403)
            ->assertJsonPath('errors.permissions', ['gyms.create']);

        // Custom role holding only roles.manage + portal.admin cannot grant what it lacks.
        $limited = $this->postJson('/api/v1/admin/roles', ['name' => 'Role Editor', 'permissions' => ['portal.admin', 'roles.manage']])
            ->assertCreated()->json('data.id');
        $editor = $this->inGym($gym, function () use ($gym) {
            $u = \App\Models\User::factory()->create(['gym_id' => $gym->id]);
            $u->assignRole('Role Editor');

            return $u;
        });
        $this->actingAsUser($editor);
        $this->postJson('/api/v1/admin/roles', ['name' => 'Sneaky', 'permissions' => ['settings.manage']])->assertStatus(403);
        $this->putJson("/api/v1/admin/roles/{$limited}", ['permissions' => ['portal.admin', 'roles.manage', 'players.delete']])->assertStatus(403);
        $ownerRole = Role::where('gym_id', $gym->id)->where('name', 'Gym Owner')->first();
        $this->postJson("/api/v1/admin/roles/{$ownerRole->id}/duplicate")->assertStatus(403);
    }

    public function test_cross_tenant_role_is_404_and_templates_are_platform_only(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $foreign = Role::where('gym_id', $other->id)->first();
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson("/api/v1/admin/roles/{$foreign->id}")->assertStatus(404);
        $this->getJson('/api/v1/admin/role-templates')->assertStatus(403);

        $this->actingAsUser($this->superAdmin());
        $this->getJson('/api/v1/admin/role-templates')->assertOk()->assertJsonPath('meta.total', 7);
        $this->postJson('/api/v1/admin/role-templates', ['name' => 'Physio', 'permissions' => ['portal.coach']])->assertCreated()
            ->assertJsonPath('data.is_template', true);
    }

    public function test_users_listing_filters_and_role_assignment(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $owner = $this->adminOf($gym);
        $coach = $this->coachOf($gym);
        $this->playerOf($gym, $coach);
        $foreign = $this->coachOf($other);
        $this->actingAsUser($owner);

        $this->getJson('/api/v1/admin/users')->assertOk()->assertJsonPath('meta.total', 3);
        $this->getJson('/api/v1/admin/users?filter[role]=Coach')->assertOk()->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.roles.0.name', 'Coach');
        $this->getJson('/api/v1/admin/users?filter[type]=player')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("/api/v1/admin/users/{$foreign->id}")->assertStatus(404);

        $manager = Role::where('gym_id', $gym->id)->where('name', 'Gym Manager')->first();
        $this->putJson("/api/v1/admin/users/{$coach->id}/roles", ['roles' => [$manager->id]])->assertOk()
            ->assertJsonPath('data.roles.0.name', 'Gym Manager');
        $this->putJson("/api/v1/admin/users/{$owner->id}/roles", ['roles' => []])->assertStatus(422);
        $this->postJson("/api/v1/admin/users/{$coach->id}/suspend")->assertOk()->assertJsonPath('data.status', 'suspended');
    }
}
