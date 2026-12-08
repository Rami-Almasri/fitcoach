<?php

namespace Tests\Feature\Progress;

use App\Events\CheckInSubmitted;
use App\Models\CheckIn;
use App\Models\CheckInAssignment;
use App\Models\RecoveryLog;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;
use Tests\Feature\Progress\Concerns\ProgressFixtures;
use Tests\TestCase;

class ProgressCheckInTest extends TestCase
{
    use ProgressFixtures;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Storage::fake('public');
        $this->setUpGymWithCoachAndPlayer();
    }

    private function formPayload(): array
    {
        return [
            'name' => ['en' => 'Weekly Check-in', 'ar' => 'المتابعة الأسبوعية'],
            'frequency' => 'weekly',
            'due_weekday' => now()->dayOfWeek,
            'questions' => [
                ['type' => 'rating', 'label' => 'Sleep quality', 'is_required' => true, 'min' => 1, 'max' => 5, 'metric_key' => 'sleep'],
                ['type' => 'scale', 'label' => 'Energy', 'min' => 1, 'max' => 10, 'is_required' => true, 'metric_key' => 'energy'],
                ['type' => 'number', 'label' => 'Weight', 'min' => 30, 'max' => 300],
                ['type' => 'yes_no', 'label' => 'Followed plan?'],
                ['type' => 'select', 'label' => 'Mood', 'options' => [['value' => 'good', 'label' => ['en' => 'Good']], ['value' => 'bad', 'label' => 'Bad']]],
                ['type' => 'multiselect', 'label' => 'Struggles', 'options' => [['value' => 'sleep', 'label' => 'Sleep'], ['value' => 'diet', 'label' => 'Diet']]],
                ['type' => 'date', 'label' => 'Last cheat meal'],
                ['type' => 'photo', 'label' => 'Front photo'],
                ['type' => 'textarea', 'label' => 'Notes'],
            ],
        ];
    }

    public function test_builder_nested_save_update_reorder_duplicate(): void
    {
        $this->actingAsUser($this->coach);
        $form = $this->postJson('/api/v1/coach/check-in-forms', $this->formPayload())->assertCreated()->json('data');
        $this->assertCount(9, $form['questions']);
        $this->assertSame('Sleep quality', $form['questions'][0]['label']);

        // validation: select without options, min >= max
        $bad = $this->formPayload();
        $bad['questions'][4]['options'] = [];
        $bad['questions'][1]['min'] = 10;
        $this->postJson('/api/v1/coach/check-in-forms', $bad)->assertStatus(422)
            ->assertJsonStructure(['errors' => ['questions.4.options', 'questions.1.max']]);

        // update: keep q1 (renamed), drop the rest, add a new one
        $q1 = $form['questions'][0]['id'];
        $updated = $this->putJson("/api/v1/coach/check-in-forms/{$form['id']}", ['questions' => [
            ['id' => $q1, 'type' => 'rating', 'label' => 'Sleep', 'is_required' => true],
            ['type' => 'text', 'label' => 'Wins this week'],
        ]])->assertOk()->json('data');
        $this->assertCount(2, $updated['questions']);
        $this->assertSame($q1, $updated['questions'][0]['id']);
        $this->assertSame('Sleep', $updated['questions'][0]['label']);

        $ids = array_column($updated['questions'], 'id');
        $this->postJson("/api/v1/coach/check-in-forms/{$form['id']}/reorder", ['question_ids' => array_reverse($ids)])
            ->assertOk()->assertJsonPath('data.questions.0.id', $ids[1]);

        $copy = $this->postJson("/api/v1/coach/check-in-forms/{$form['id']}/duplicate")->assertCreated()->json('data');
        $this->assertNotSame($form['id'], $copy['id']);
        $this->assertCount(2, $copy['questions']);
        $this->assertStringContainsString('(copy)', $copy['name']);

        $this->actingAsUser($this->player)->getJson('/api/v1/coach/check-in-forms')->assertForbidden();
    }

    private function assignedCheckIn(): array
    {
        $this->actingAsUser($this->coach);
        $form = $this->postJson('/api/v1/coach/check-in-forms', $this->formPayload())->assertCreated()->json('data');
        $this->postJson("/api/v1/coach/check-in-forms/{$form['id']}/assign", ['player_ids' => [$this->player->player->id]])->assertOk();
        $checkIn = CheckIn::withoutGymScope()->where('player_id', $this->player->player->id)->firstOrFail();

        return [$form, $checkIn];
    }

    public function test_assign_rejects_unassigned_player(): void
    {
        $this->actingAsUser($this->coach);
        $form = $this->postJson('/api/v1/coach/check-in-forms', $this->formPayload())->json('data');
        $stranger = $this->makePlayer();
        $this->postJson("/api/v1/coach/check-in-forms/{$form['id']}/assign", ['player_ids' => [$stranger->player->id]])
            ->assertStatus(422)->assertJsonStructure(['errors' => ['player_ids']]);
    }

    public function test_submit_validation_per_question_type(): void
    {
        [$form, $checkIn] = $this->assignedCheckIn();
        $q = collect($form['questions'])->keyBy('label');
        $this->actingAsUser($this->player)->getJson('/api/v1/player/check-ins?scope=pending')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("/api/v1/player/check-ins/{$checkIn->id}")->assertOk()->assertJsonCount(9, 'data.questions');

        $res = $this->postJson("/api/v1/player/check-ins/{$checkIn->id}/submit", ['answers' => [
            $q['Energy']['id'] => 11,                 // out of range
            $q['Weight']['id'] => 'heavy',            // not numeric
            $q['Followed plan?']['id'] => 'maybe',    // not boolean
            $q['Mood']['id'] => 'great',              // not an option
            $q['Struggles']['id'] => ['sleep', 'x'],  // invalid option
            $q['Last cheat meal']['id'] => '12/2026', // bad date
            $q['Front photo']['id'] => 'not-a-file',
        ]])->assertStatus(422);
        $errors = array_keys($res->json('errors'));
        foreach (['Sleep quality', 'Energy', 'Weight', 'Followed plan?', 'Mood', 'Struggles', 'Last cheat meal', 'Front photo'] as $label) {
            $this->assertContains('answers.'.$q[$label]['id'], $errors, $label);
        }
    }

    public function test_submit_success_dispatches_event_syncs_metrics_and_review_flow(): void
    {
        [$form, $checkIn] = $this->assignedCheckIn();
        $q = collect($form['questions'])->keyBy('label');
        Event::fake([CheckInSubmitted::class]);

        $this->actingAsUser($this->player)->post("/api/v1/player/check-ins/{$checkIn->id}/submit", ['answers' => [
            $q['Sleep quality']['id'] => 4,
            $q['Energy']['id'] => 8,
            $q['Weight']['id'] => 82.5,
            $q['Followed plan?']['id'] => '1',
            $q['Mood']['id'] => 'good',
            $q['Struggles']['id'] => ['diet'],
            $q['Last cheat meal']['id'] => now()->toDateString(),
            $q['Front photo']['id'] => UploadedFile::fake()->image('p.jpg', 300, 400),
            $q['Notes']['id'] => 'Good week',
        ]], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.status', 'submitted');

        Event::assertDispatched(CheckInSubmitted::class);
        $detail = $this->getJson("/api/v1/player/check-ins/{$checkIn->id}")->json('data');
        $photo = collect($detail['questions'])->firstWhere('type', 'photo');
        $this->assertStringContainsString('signature=', $photo['answer']['photo_url']);
        $this->assertSame(['diet'], collect($detail['questions'])->firstWhere('label', 'Struggles')['answer']['value']);

        $log = RecoveryLog::withoutGymScope()->where('player_id', $this->player->player->id)->first();
        $this->assertSame(4, $log->sleep_quality);
        $this->assertNotNull($log->fatigue);

        // second submit rejected
        $this->postJson("/api/v1/player/check-ins/{$checkIn->id}/submit", ['answers' => []])->assertStatus(422);

        // coach sees submission, reviews it; player notified
        $this->actingAsUser($this->coach)->getJson('/api/v1/coach/check-ins?filter[status]=submitted')->assertOk()->assertJsonPath('meta.total', 1);
        $this->postJson("/api/v1/coach/check-ins/{$checkIn->id}/review", ['feedback' => 'Great job'])
            ->assertOk()->assertJsonPath('data.status', 'reviewed')->assertJsonPath('data.coach_feedback', 'Great job');
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $this->player->id]);

        // other coach cannot see it
        $this->actingAsUser($this->makeCoach())->getJson("/api/v1/coach/check-ins/{$checkIn->id}")->assertNotFound();
    }

    public function test_generate_command_creates_marks_overdue_and_reminds(): void
    {
        $this->actingAsUser($this->coach);
        $payload = $this->formPayload();
        $payload['due_weekday'] = null;
        $form = $this->postJson('/api/v1/coach/check-in-forms', $payload)->json('data');
        // start in 3 days → outside 2-day lead window → nothing yet
        $this->postJson("/api/v1/coach/check-in-forms/{$form['id']}/assign", [
            'player_ids' => [$this->player->player->id], 'start_date' => now()->addDays(3)->toDateString(),
        ])->assertOk();
        $this->assertSame(0, CheckIn::withoutGymScope()->count());

        // pretend the assignment started 2 weeks ago → generation catches up, past ones become overdue
        CheckInAssignment::withoutGymScope()->update(['next_due_at' => now()->subDays(14)->setTime(23, 59, 59)]);
        $this->setGymSetting('notifications.checkin_reminder_hour', 0);
        $this->artisan('checkins:generate', ['--gym' => $this->gym->id])->assertSuccessful();

        $statuses = CheckIn::withoutGymScope()->orderBy('due_at')->pluck('status')->all();
        $this->assertSame(['missed', 'overdue', 'pending'], $statuses);
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $this->player->id]);

        // idempotent
        $this->artisan('checkins:generate', ['--gym' => $this->gym->id])->assertSuccessful();
        $this->assertSame(3, CheckIn::withoutGymScope()->count());
    }
}
