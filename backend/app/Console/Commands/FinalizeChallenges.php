<?php

namespace App\Console\Commands;

use App\Models\Challenge;
use App\Services\Gamification\ChallengeService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

/** Finalizes ended challenges (final ranks + points rewards) and refreshes progress of running ones. */
class FinalizeChallenges extends Command
{
    protected $signature = 'challenges:finalize';

    protected $description = 'Finalize ended challenges, award points, and refresh active challenge progress';

    public function handle(ChallengeService $service): int
    {
        $finalized = 0;
        $refreshed = 0;
        Challenge::withoutGymScope()->where('status', 'active')->orderBy('id')->chunkById(100, function ($challenges) use ($service, &$finalized, &$refreshed) {
            foreach ($challenges as $c) {
                try {
                    tenant()->runAs((int) $c->gym_id, function () use ($service, $c, &$finalized, &$refreshed) {
                        $challenge = Challenge::find($c->id);
                        if ($challenge->ends_at && $challenge->ends_at->isPast()) {
                            $service->finalize($challenge);
                            $finalized++;
                        } else {
                            $service->refresh($challenge);
                            $refreshed++;
                        }
                    });
                } catch (\Throwable $e) {
                    Log::warning('challenges:finalize failed', ['id' => $c->id, 'error' => $e->getMessage()]);
                }
            }
        });
        $this->info("finalized: {$finalized}, refreshed: {$refreshed}");

        return self::SUCCESS;
    }
}
