<?php

namespace Tests\Feature\Admin;

use App\Models\CustomField;
use App\Models\ExperienceLevel;
use App\Models\Player;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminPlayersTest extends TestCase
{
    public function test_admin_crud_with_custom_fields(): void
    {
        Notification::fake();
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $level = ExperienceLevel::withoutGymScope()->whereNull('gym_id')->first();
        $this->inGym($gym, fn () => CustomField::create([
            'entity_type' => 'player', 'key' => 'favorite_time', 'label' => ['en' => 'Favorite time'],
            'type' => 'select', 'options' => ['morning', 'evening'], 'is_required' => true,
        ]));
        $this->actingAsUser($this->adminOf($gym));

        $this->postJson('/api/v1/admin/players', [
            'first_name' => 'Pat', 'email' => 'pat@p.test', 'custom_fields' => ['favorite_time' => 'noon'],
        ])->assertStatus(422)->assertJsonValidationErrors(['custom_fields.favorite_time']);

        $this->postJson('/api/v1/admin/players', ['first_name' => 'Pat', 'email' => 'pat@p.test'])
            ->assertStatus(422)->assertJsonValidationErrors(['custom_fields.favorite_time']);

        $res = $this->postJson('/api/v1/admin/players', [
            'first_name' => 'Pat', 'last_name' => 'Doe', 'email' => 'pat@p.test', 'coach_id' => $coach->coach->id,
            'experience_level_id' => $level->id, 'gender' => 'female', 'tags' => ['vip'],
            'emergency_contact_name' => 'Mom', 'custom_fields' => ['favorite_time' => 'morning'],
        ])->assertCreated()
            ->assertJsonPath('data.coach.id', $coach->coach->id)
            ->assertJsonPath('data.experience_level.id', $level->id)
            ->assertJsonPath('data.emergency_contact.name', 'Mom')
            ->assertJsonPath('data.custom_fields.favorite_time', 'morning');
        $id = $res->json('data.id');

        $this->putJson("/api/v1/admin/players/{$id}", ['weight_kg' => 70.5, 'tags' => ['vip', 'morning']])
            ->assertOk()->assertJsonPath('data.weight_kg', 70.5);

        $this->postJson("/api/v1/admin/players/{$id}/suspend")->assertOk()->assertJsonPath('data.status', 'suspended')
            ->assertJsonPath('data.user_status', 'suspended');
        $this->postJson("/api/v1/admin/players/{$id}/activate")->assertOk()->assertJsonPath('data.user_status', 'active');

        $this->deleteJson("/api/v1/admin/players/{$id}")->assertOk();
        $this->assertSoftDeleted('players', ['id' => $id]);
        $this->postJson("/api/v1/admin/players/{$id}/restore")->assertOk();
    }

    public function test_filters_sort_pagination_and_cross_tenant(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $coach = $this->coachOf($gym);
        $p1 = $this->playerOf($gym, $coach);
        $p2 = $this->playerOf($gym);
        $p2->player->update(['status' => 'inactive', 'tags' => ['vip']]);
        $this->playerOf($gym);
        $foreign = $this->playerOf($other);
        $this->actingAsUser($this->adminOf($gym));

        $this->getJson('/api/v1/admin/players?per_page=2')->assertOk()->assertJsonPath('meta.total', 3)->assertJsonPath('meta.last_page', 2);
        $this->getJson('/api/v1/admin/players?filter[status]=inactive')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("/api/v1/admin/players?filter[coach_id]={$coach->coach->id}")->assertOk()->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $p1->player->id);
        $this->getJson('/api/v1/admin/players?filter[coach_id]=none')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/v1/admin/players?filter[tags]=vip')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/admin/players?search='.urlencode($p1->email))->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/admin/players?sort=name')->assertOk();

        $this->getJson("/api/v1/admin/players/{$foreign->player->id}")->assertStatus(404);
        $this->deleteJson("/api/v1/admin/players/{$foreign->player->id}")->assertStatus(404);
    }

    public function test_coach_portal_sees_only_own_players_and_auto_assigns(): void
    {
        Notification::fake();
        $gym = $this->makeGym();
        $coachA = $this->coachOf($gym);
        $coachB = $this->coachOf($gym);
        $mine = $this->playerOf($gym, $coachA);
        $theirs = $this->playerOf($gym, $coachB);
        $this->actingAsUser($coachA);

        $this->getJson('/api/v1/coach/players')->assertOk()->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $mine->player->id);
        $this->getJson("/api/v1/coach/players/{$theirs->player->id}")->assertStatus(403);
        $this->putJson("/api/v1/coach/players/{$theirs->player->id}", ['first_name' => 'X'])->assertStatus(403);
        $this->getJson("/api/v1/coach/players/{$mine->player->id}")->assertOk();

        $res = $this->postJson('/api/v1/coach/players', ['first_name' => 'New', 'email' => 'new@p.test'])->assertCreated();
        $this->assertSame($coachA->coach->id, $res->json('data.coach_id'));

        // A coach cannot assign coaches (no players.assign_coach) nor use admin endpoints.
        $this->postJson('/api/v1/coach/players', ['first_name' => 'N', 'email' => 'n2@p.test', 'coach_id' => $coachB->coach->id])->assertStatus(403);
        $this->getJson('/api/v1/admin/players')->assertStatus(403);
    }

    public function test_assign_coach_capacity_and_other_gym(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $coach = $this->coachOf($gym);
        $coach->coach->update(['max_clients' => 1]);
        $foreignCoach = $this->coachOf($other);
        $p1 = $this->playerOf($gym);
        $p2 = $this->playerOf($gym);
        $this->actingAsUser($this->adminOf($gym));

        $this->putJson("/api/v1/admin/players/{$p1->player->id}/coach", ['coach_id' => $foreignCoach->coach->id])->assertStatus(422);
        $this->putJson("/api/v1/admin/players/{$p1->player->id}/coach", ['coach_id' => $coach->coach->id])->assertOk()
            ->assertJsonPath('data.coach_id', $coach->coach->id);
        $this->putJson("/api/v1/admin/players/{$p2->player->id}/coach", ['coach_id' => $coach->coach->id])->assertStatus(422)
            ->assertJsonValidationErrors(['coach_id']);
        $this->putJson("/api/v1/admin/players/{$p2->player->id}/coach", ['coach_id' => $coach->coach->id, 'force' => true])->assertOk();
        $this->putJson("/api/v1/admin/players/{$p2->player->id}/coach", ['coach_id' => null])->assertOk()->assertJsonPath('data.coach_id', null);
    }

    public function test_bulk_actions_validate_tenant_ids(): void
    {
        $gym = $this->makeGym();
        $other = $this->makeGym();
        $coach = $this->coachOf($gym);
        $p1 = $this->playerOf($gym);
        $p2 = $this->playerOf($gym);
        $foreign = $this->playerOf($other);
        $this->actingAsUser($this->adminOf($gym));
        $ids = [$p1->player->id, $p2->player->id];

        $this->postJson('/api/v1/admin/players/bulk', ['action' => 'suspend', 'ids' => [...$ids, $foreign->player->id]])
            ->assertStatus(422)->assertJsonValidationErrors(['ids']);
        $this->postJson('/api/v1/admin/players/bulk', ['action' => 'explode', 'ids' => $ids])->assertStatus(422);

        $this->postJson('/api/v1/admin/players/bulk', ['action' => 'suspend', 'ids' => $ids])->assertOk()->assertJsonPath('data.affected', 2);
        $this->assertSame(2, Player::withoutGymScope()->whereIn('id', $ids)->where('status', 'suspended')->count());

        $this->postJson('/api/v1/admin/players/bulk', ['action' => 'assign_coach', 'ids' => $ids, 'coach_id' => $coach->coach->id])->assertOk();
        $this->assertSame(2, Player::withoutGymScope()->where('coach_id', $coach->coach->id)->count());

        $this->postJson('/api/v1/admin/players/bulk', ['action' => 'delete', 'ids' => $ids])->assertOk();
        $this->assertSoftDeleted('players', ['id' => $p1->player->id]);
    }

    public function test_csv_import_reports_bad_rows_and_template(): void
    {
        Notification::fake();
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $existing = $this->playerOf($gym);
        $this->actingAsUser($this->adminOf($gym));

        $csv = implode("\n", [
            'first_name,last_name,email,gender,date_of_birth,coach_email,experience_level,tags',
            "Ana,One,ana@import.test,female,1990-05-01,{$coach->email},beginner,a|b",
            ',NoName,bad-email,alien,not-a-date,,unknown-level,',
            "Dup,User,{$existing->email},,,,,",
            ',,,,,,,',
            'Ben,Two,ben@import.test,male,,,,',
        ]);
        $file = UploadedFile::fake()->createWithContent('players.csv', $csv);

        $res = $this->post('/api/v1/admin/players/import', ['file' => $file])->assertOk();
        $this->assertSame(2, $res->json('data.created'));
        $this->assertSame(2, $res->json('data.skipped'));
        $this->assertCount(1, $res->json('data.failed'));
        $this->assertSame(3, $res->json('data.failed.0.row'));
        $this->assertArrayHasKey('email', $res->json('data.failed.0.errors'));
        $this->assertArrayHasKey('first_name', $res->json('data.failed.0.errors'));
        $this->assertArrayHasKey('experience_level', $res->json('data.failed.0.errors'));

        $ana = User::where('email', 'ana@import.test')->first();
        $this->assertSame($coach->coach->id, Player::withoutGymScope()->where('user_id', $ana->id)->value('coach_id'));

        $this->post('/api/v1/admin/players/import', ['file' => UploadedFile::fake()->createWithContent('p.csv', "foo,bar\n1,2")])
            ->assertStatus(422);

        $this->get('/api/v1/admin/players/import/template')->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_export_streams_csv_and_requires_permission(): void
    {
        $gym = $this->makeGym();
        $p = $this->playerOf($gym);
        $this->actingAsUser($this->adminOf($gym));

        $res = $this->get('/api/v1/admin/players/export')->assertOk();
        $this->assertStringContainsString($p->email, $res->streamedContent());

        $this->actingAsUser($this->userWithRole($gym, 'Receptionist'));
        $this->get('/api/v1/admin/players/export')->assertStatus(403);
    }

    public function test_goals_notes_and_activity(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $other = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $pid = $player->player->id;
        $this->actingAsUser($coach);

        $goal = $this->postJson("/api/v1/coach/players/{$pid}/goals", ['title' => 'Lose 5kg', 'target_weight_kg' => 70, 'is_primary' => true])
            ->assertCreated()->json('data.id');
        $this->putJson("/api/v1/coach/players/{$pid}/goals/{$goal}", ['status' => 'achieved'])->assertOk()
            ->assertJsonPath('data.status', 'achieved');
        $this->getJson("/api/v1/coach/players/{$pid}/goals")->assertOk()->assertJsonPath('meta.total', 1);
        $this->postJson("/api/v1/coach/players/{$pid}/goals", [])->assertStatus(422);

        $note = $this->postJson("/api/v1/coach/players/{$pid}/notes", ['body' => 'Knee issue, avoid deep squats', 'is_pinned' => true])
            ->assertCreated()->json('data.id');
        $this->getJson("/api/v1/coach/players/{$pid}/notes")->assertOk()->assertJsonPath('data.0.is_pinned', true);

        $activity = $this->getJson("/api/v1/coach/players/{$pid}/activity")->assertOk();
        $this->assertGreaterThan(0, $activity->json('meta.total'));
        $this->assertStringNotContainsString('Knee issue', json_encode($activity->json()));

        // Another coach: not their player.
        $this->actingAsUser($other);
        $this->getJson("/api/v1/coach/players/{$pid}/notes")->assertStatus(403);
        $this->getJson("/api/v1/coach/players/{$pid}/goals")->assertStatus(403);

        // Players never reach notes.
        $this->actingAsUser($player);
        $this->getJson("/api/v1/coach/players/{$pid}/notes")->assertStatus(403);

        // Owner (view_all + notes.manage) can read & delete the note.
        $this->actingAsUser($this->adminOf($gym));
        $this->deleteJson("/api/v1/coach/players/{$pid}/notes/{$note}")->assertOk();
        $this->getJson("/api/v1/admin/players/{$pid}/activity")->assertOk();
    }
}
