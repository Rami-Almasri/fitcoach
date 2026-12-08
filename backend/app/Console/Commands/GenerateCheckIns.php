<?php

namespace App\Console\Commands;

use App\Models\Gym;
use App\Services\Progress\CheckInService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Console\Command;

/**
 * Creates due check-ins from active assignments (per gym timezone), flags overdue/missed ones and sends
 * `checkin.due` reminders once the gym's local hour reaches notifications.checkin_reminder_hour.
 * Idempotent: safe to run every hour (scheduled hourly so each gym's reminder hour is honoured).
 */
class GenerateCheckIns extends Command
{
    protected $signature = 'checkins:generate {--gym= : Only this gym id}';

    protected $description = 'Generate due check-ins, mark overdue/missed and send reminders';

    public function handle(CheckInService $service, TenantContext $tenant): int
    {
        $gyms = Gym::query()->whereIn('status', ['active', 'trial'])
            ->when($this->option('gym'), fn ($q, $id) => $q->whereKey($id))
            ->get();

        foreach ($gyms as $gym) {
            try {
                $stats = $tenant->runAs($gym->id, fn () => $service->runForGym($gym));
                $this->line("Gym {$gym->id}: ".json_encode($stats));
            } catch (\Throwable $e) {
                report($e);
                $this->error("Gym {$gym->id}: {$e->getMessage()}");
            }
        }

        return self::SUCCESS;
    }
}
