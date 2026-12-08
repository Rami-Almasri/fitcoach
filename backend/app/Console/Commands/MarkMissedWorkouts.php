<?php

namespace App\Console\Commands;

use App\Models\Player;
use App\Models\ScheduledWorkout;
use App\Services\Training\TrainingClock;
use App\Support\Tenancy\TenantContext;
use Illuminate\Console\Command;

/**
 * Marks past scheduled workouts as missed. A workout is missed when its scheduled_date is before "today" in the
 * player's timezone (user tz → gym tz). Skips paused assignments and sessions with an in-progress log.
 */
class MarkMissedWorkouts extends Command
{
    protected $signature = 'training:mark-missed {--gym= : Limit to one gym id}';

    protected $description = 'Mark past scheduled workouts as missed (per player/gym timezone)';

    public function handle(TenantContext $tenant, TrainingClock $clock): int
    {
        $tenant->bypass();
        $marked = 0;
        // Earliest possible "today" across timezones is UTC-12 → candidates are dated before UTC today + 1.
        $cutoff = now('UTC')->addDay()->toDateString();

        try {
            ScheduledWorkout::query()
                ->where('status', 'scheduled')
                ->whereDate('scheduled_date', '<', $cutoff)
                ->when($this->option('gym'), fn ($q, $g) => $q->where('gym_id', (int) $g))
                ->where(fn ($q) => $q->whereNull('program_assignment_id')
                    ->orWhereHas('assignment', fn ($a) => $a->where('status', '!=', 'paused')))
                ->whereDoesntHave('logs', fn ($q) => $q->where('status', 'in_progress'))
                ->orderBy('id')
                ->chunkById(500, function ($rows) use ($clock, &$marked) {
                    $players = Player::withoutGymScope()->with('user:id,timezone')
                        ->whereIn('id', $rows->pluck('player_id')->unique())->get()->keyBy('id');
                    $ids = [];
                    foreach ($rows as $row) {
                        $player = $players->get($row->player_id);
                        if (! $player) {
                            continue;
                        }
                        if ($row->scheduled_date->toDateString() < $clock->today($player)) {
                            $ids[] = $row->id;
                        }
                    }
                    if ($ids) {
                        $marked += ScheduledWorkout::withoutGymScope()->whereIn('id', $ids)->where('status', 'scheduled')
                            ->update(['status' => 'missed', 'updated_at' => now()]);
                    }
                });
        } finally {
            $tenant->bypass(false);
        }

        $this->info("Marked {$marked} scheduled workout(s) as missed.");

        return self::SUCCESS;
    }
}
