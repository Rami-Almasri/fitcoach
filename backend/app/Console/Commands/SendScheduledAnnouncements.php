<?php

namespace App\Console\Commands;

use App\Services\Communication\AnnouncementService;
use Illuminate\Console\Command;

class SendScheduledAnnouncements extends Command
{
    protected $signature = 'announcements:send-scheduled';

    protected $description = 'Queue delivery of scheduled announcements that are due';

    public function handle(AnnouncementService $service): int
    {
        tenant()->bypass(); // system job: spans all gyms
        $count = $service->dispatchDue();
        $this->info("Queued {$count} announcement(s).");

        return self::SUCCESS;
    }
}
