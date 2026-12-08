<?php

namespace App\Console\Commands;

use App\Services\Admin\SystemHealthService;
use Illuminate\Console\Command;

/** Scheduled every minute; lets System Health report whether the scheduler is running. */
class HeartbeatCommand extends Command
{
    protected $signature = 'fitcoach:heartbeat';

    protected $description = 'Record a scheduler heartbeat (used by Admin → System health)';

    public function handle(SystemHealthService $health): int
    {
        $health->beat();

        return self::SUCCESS;
    }
}
