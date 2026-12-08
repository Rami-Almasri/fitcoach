<?php

namespace Tests\Feature\Progress\Concerns;

use App\Models\Coach;
use App\Models\Gym;
use App\Models\MeasurementType;
use App\Models\Player;
use App\Models\User;
use Database\Seeders\Modules\M06ProgressSeeder;

trait ProgressFixtures
{
    protected Gym $gym;

    protected User $coach;

    protected User $player;

    /**
     * Dev-only escape hatch while other modules are being built in parallel: set
     * PROGRESS_MIGRATION_EXCLUDE=2026_01_11,2026_01_12 to skip broken in-progress migrations.
     * Default behaviour (env unset) is the standard full migrate:fresh.
     */
    protected function migrateFreshUsing(): array
    {
        $options = parent::migrateFreshUsing();
        $exclude = array_filter(explode(',', (string) env('PROGRESS_MIGRATION_EXCLUDE', '')));
        if ($exclude) {
            $files = collect(glob(database_path('migrations/*.php')))
                ->reject(fn ($f) => collect($exclude)->contains(fn ($p) => str_starts_with(basename($f), trim($p))))
                ->values()->all();
            $options['--path'] = $files;
            $options['--realpath'] = true;
        }

        return $options;
    }

    protected function setUpGymWithCoachAndPlayer(): void
    {
        (new M06ProgressSeeder)->seedNotificationTemplates();
        $this->gym = $this->makeGym(['timezone' => 'UTC']);
        $this->coach = $this->coachOf($this->gym);
        $this->refreshProfiles($this->coach);
        $this->player = $this->makePlayer($this->coach);
    }

    /** Profiles loaded outside the tenant context come back null; reload them inside the gym. */
    protected function refreshProfiles(User ...$users): void
    {
        foreach ($users as $u) {
            $u->setRelation('coach', Coach::withoutGymScope()->where('user_id', $u->id)->first());
            $u->setRelation('player', Player::withoutGymScope()->where('user_id', $u->id)->first());
        }
    }

    protected function makeCoach(?Gym $gym = null): User
    {
        $u = $this->coachOf($gym ?? $this->gym);
        $this->refreshProfiles($u);

        return $u;
    }

    protected function makePlayer(?User $coach = null, ?Gym $gym = null): User
    {
        $u = $this->playerOf($gym ?? $this->gym, $coach);
        if ($coach) {
            // core helper reads $coach->coach outside the tenant (null) → link explicitly
            $coachId = Coach::withoutGymScope()->where('user_id', $coach->id)->value('id');
            Player::withoutGymScope()->where('user_id', $u->id)->update(['coach_id' => $coachId]);
        }
        $this->refreshProfiles($u);

        return $u;
    }

    protected function measurementType(string $slug, string $kind = 'length', ?int $gymId = null): MeasurementType
    {
        return MeasurementType::withoutGymScope()->firstOrCreate(
            ['gym_id' => $gymId, 'slug' => $slug],
            ['name' => ['en' => ucfirst(str_replace('-', ' ', $slug))], 'unit_kind' => $kind,
                'default_unit' => MeasurementType::CANONICAL_UNITS[$kind] ?? null, 'is_active' => true]
        );
    }

    protected function setGymSetting(string $key, mixed $value): void
    {
        settings()->set($key, $value, $this->gym->id);
    }

    protected function enableFeature(string $key): void
    {
        features()->setForGym($this->gym->id, [$key => true]);
    }
}
