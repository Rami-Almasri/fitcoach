<?php

namespace Tests\Feature\Progress;

use App\Models\AppointmentType;
use App\Models\ClassBooking;
use App\Models\Coach;
use Carbon\CarbonImmutable;
use Tests\Feature\Progress\Concerns\ProgressFixtures;
use Tests\TestCase;

class ProgressSchedulingTest extends TestCase
{
    use ProgressFixtures;

    protected function setUp(): void
    {
        parent::setUp();
        $this->setUpGymWithCoachAndPlayer();
        // availability every day 08:00-20:00 (gym tz = UTC)
        Coach::withoutGymScope()->whereKey($this->coach->coach->id)->update(['availability' => json_encode(
            collect(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])->mapWithKeys(fn ($d) => [$d => [['08:00', '20:00']]])->all()
        )]);
    }

    private function at(int $daysAhead, string $time): string
    {
        return CarbonImmutable::parse(now()->addDays($daysAhead)->toDateString().' '.$time, 'UTC')->toIso8601String();
    }

    public function test_appointment_overlap_availability_and_transitions(): void
    {
        $type = AppointmentType::withoutGymScope()->create(['gym_id' => null, 'slug' => 'pt', 'name' => ['en' => 'PT'], 'duration_minutes' => 60, 'is_active' => true]);
        $pid = $this->player->player->id;
        $this->actingAsUser($this->coach);

        $a = $this->postJson('/api/v1/coach/appointments', ['player_id' => $pid, 'appointment_type_id' => $type->id, 'starts_at' => $this->at(2, '10:00')])
            ->assertCreated()->assertJsonPath('data.status', 'scheduled')->assertJsonPath('data.duration_minutes', 60)->json('data');

        // overlapping → 422
        $this->postJson('/api/v1/coach/appointments', ['player_id' => $pid, 'starts_at' => $this->at(2, '10:30'), 'ends_at' => $this->at(2, '11:30')])
            ->assertStatus(422)->assertJsonStructure(['errors' => ['starts_at']]);
        // adjacent is fine
        $this->postJson('/api/v1/coach/appointments', ['player_id' => $pid, 'starts_at' => $this->at(2, '11:00'), 'ends_at' => $this->at(2, '11:30')])->assertCreated();
        // outside availability → 422 unless override
        $this->postJson('/api/v1/coach/appointments', ['player_id' => $pid, 'starts_at' => $this->at(3, '21:00'), 'ends_at' => $this->at(3, '21:30')])->assertStatus(422);
        $this->postJson('/api/v1/coach/appointments', ['player_id' => $pid, 'starts_at' => $this->at(3, '21:00'), 'ends_at' => $this->at(3, '21:30'), 'override_availability' => true])->assertCreated();

        // transitions
        $this->patchJson("/api/v1/coach/appointments/{$a['id']}/status", ['status' => 'confirmed'])->assertOk()->assertJsonPath('data.status', 'confirmed');
        $this->patchJson("/api/v1/coach/appointments/{$a['id']}/status", ['status' => 'completed'])->assertOk();
        $this->patchJson("/api/v1/coach/appointments/{$a['id']}/status", ['status' => 'scheduled'])->assertStatus(422);

        // not assigned player → 404, other coach can't see
        $this->postJson('/api/v1/coach/appointments', ['player_id' => $this->makePlayer()->player->id, 'starts_at' => $this->at(4, '10:00')])->assertNotFound();
        $this->actingAsUser($this->makeCoach())->getJson("/api/v1/coach/appointments/{$a['id']}")->assertNotFound();
    }

    public function test_player_booking_and_cancel(): void
    {
        $this->actingAsUser($this->player);
        $a = $this->postJson('/api/v1/player/appointments', ['starts_at' => $this->at(2, '09:00')])->assertCreated()->json('data');
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $this->coach->id]);
        $this->postJson('/api/v1/player/appointments', ['starts_at' => $this->at(2, '09:30')])->assertStatus(422); // overlap
        $this->postJson('/api/v1/player/appointments', ['starts_at' => $this->at(2, '22:00')])->assertStatus(422); // availability
        $this->postJson("/api/v1/player/appointments/{$a['id']}/cancel", ['reason' => 'Sick'])->assertOk()->assertJsonPath('data.status', 'cancelled');

        $this->setGymSetting('calendar.player_booking_enabled', false);
        $this->postJson('/api/v1/player/appointments', ['starts_at' => $this->at(3, '09:00')])->assertForbidden();
    }

    private function classSession(int $capacity): int
    {
        $this->enableFeature('classes');
        $admin = $this->adminOf($this->gym);
        $this->actingAsUser($admin);
        $class = $this->postJson('/api/v1/admin/classes', ['name' => 'HIIT', 'capacity' => $capacity, 'duration_minutes' => 45])->assertCreated()->json('data');
        $this->postJson("/api/v1/admin/classes/{$class['id']}/sessions/generate", [
            'weekdays' => [0, 1, 2, 3, 4, 5, 6], 'time' => '18:00', 'weeks' => 1, 'start_date' => now()->addDay()->toDateString(),
        ])->assertOk()->assertJsonPath('data.created', 7);

        return (int) $this->getJson("/api/v1/admin/classes/{$class['id']}/sessions")->assertOk()->json('data.0.id');
    }

    public function test_class_capacity_waitlist_and_promotion(): void
    {
        $sid = $this->classSession(2);
        $p1 = $this->player;
        $p2 = $this->makePlayer();
        $p3 = $this->makePlayer();

        $this->actingAsUser($p1)->postJson("/api/v1/player/classes/sessions/{$sid}/book")->assertCreated()->assertJsonPath('data.status', 'booked');
        $this->postJson("/api/v1/player/classes/sessions/{$sid}/book")->assertStatus(422); // duplicate
        $this->actingAsUser($p2)->postJson("/api/v1/player/classes/sessions/{$sid}/book")->assertCreated()->assertJsonPath('data.status', 'booked');
        $this->actingAsUser($p3)->postJson("/api/v1/player/classes/sessions/{$sid}/book")->assertCreated()->assertJsonPath('data.status', 'waitlisted');
        $this->getJson('/api/v1/player/classes/sessions')->assertOk()
            ->assertJsonPath('data.0.spots_left', 0)->assertJsonPath('data.0.waitlist_count', 1)->assertJsonPath('data.0.my_booking.status', 'waitlisted');

        $this->actingAsUser($p1)->postJson("/api/v1/player/classes/sessions/{$sid}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->assertSame('booked', ClassBooking::withoutGymScope()->where('session_id', $sid)->where('player_id', $p3->player->id)->value('status'));
        $this->assertSame(2, ClassBooking::withoutGymScope()->where('session_id', $sid)->where('status', 'booked')->count());

        // feature flag
        features()->setForGym($this->gym->id, ['classes' => false]);
        $this->actingAsUser($p2)->getJson('/api/v1/player/classes/sessions')->assertForbidden();
    }

    public function test_calendar_feed_merges_sources(): void
    {
        $sid = $this->classSession(5);
        $this->actingAsUser($this->player)->postJson("/api/v1/player/classes/sessions/{$sid}/book")->assertCreated();
        $this->actingAsUser($this->coach)->postJson('/api/v1/coach/appointments', ['player_id' => $this->player->player->id, 'starts_at' => $this->at(1, '10:00')])->assertCreated();
        $form = $this->postJson('/api/v1/coach/check-in-forms', ['name' => 'Weekly', 'frequency' => 'weekly', 'questions' => [['type' => 'text', 'label' => 'How?']]])->json('data');
        $this->postJson("/api/v1/coach/check-in-forms/{$form['id']}/assign", ['player_ids' => [$this->player->player->id], 'start_date' => now()->addDay()->toDateString()])->assertOk();

        $range = '?from='.now()->toDateString().'&to='.now()->addDays(6)->toDateString();
        $items = $this->actingAsUser($this->player)->getJson('/api/v1/player/calendar'.$range)->assertOk()->json('data');
        $types = collect($items)->pluck('type')->unique()->sort()->values()->all();
        $this->assertSame(['appointment', 'check_in', 'class'], $types);
        $this->assertSame(['id', 'type', 'title', 'start', 'end', 'all_day', 'color', 'status', 'link', 'meta'], array_keys($items[0]));
        $starts = collect($items)->pluck('start')->all();
        $sorted = $starts;
        sort($sorted);
        $this->assertSame($sorted, $starts);

        $coachTypes = collect($this->actingAsUser($this->coach)->getJson('/api/v1/coach/calendar'.$range)->assertOk()->json('data'))->pluck('type')->unique()->values()->all();
        $this->assertContains('appointment', $coachTypes);
        $this->assertContains('check_in', $coachTypes);
    }
}
