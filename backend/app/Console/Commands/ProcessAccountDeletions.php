<?php

namespace App\Console\Commands;

use App\Services\Privacy\AccountDeletionService;
use App\Services\Privacy\DataExportService;
use Illuminate\Console\Command;

/** Daily: anonymize accounts whose deletion retention window elapsed; purge expired data-export files. */
class ProcessAccountDeletions extends Command
{
    protected $signature = 'privacy:process-deletions';

    protected $description = 'Anonymize accounts past the deletion retention period and purge expired data exports';

    public function handle(AccountDeletionService $deletions, DataExportService $exports): int
    {
        tenant()->bypass();
        $done = $deletions->processDue(fn ($line) => $this->line($line));
        $purged = $exports->purgeExpired();
        $this->info(count($done).' account(s) anonymized, '.$purged.' expired export(s) purged.');

        return self::SUCCESS;
    }
}
