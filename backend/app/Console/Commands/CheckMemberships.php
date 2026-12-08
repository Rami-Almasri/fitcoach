<?php

namespace App\Console\Commands;

use App\Models\Membership;
use App\Services\Billing\BillingNotifier;
use App\Services\Billing\MembershipService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

/**
 * Daily membership maintenance across all gyms:
 *  - scheduled cancellations reaching period end → cancelled
 *  - paused memberships whose resume_at passed → active
 *  - period ended: auto-renewing → past_due (grace period), otherwise → expired
 *  - past_due longer than setting membership.grace_days → expired (+ membership.expired notification)
 *  - membership.expiring notification once, alerts.membership_expiring_days before the end
 */
class CheckMemberships extends Command
{
    protected $signature = 'memberships:check {--gym= : Only process this gym id}';

    protected $description = 'Advance membership lifecycle (past due, expiry, scheduled cancellations) and send expiring reminders';

    public function handle(MembershipService $service, BillingNotifier $notifier): int
    {
        $counts = ['cancelled' => 0, 'resumed' => 0, 'past_due' => 0, 'expired' => 0, 'expiring_notified' => 0];
        $gymFilter = $this->option('gym');

        $gymIds = Membership::withoutGymScope()
            ->when($gymFilter, fn ($q) => $q->where('gym_id', $gymFilter))
            ->distinct()->pluck('gym_id');

        foreach ($gymIds as $gymId) {
            tenant()->runAs((int) $gymId, function () use ($service, $notifier, $gymId, &$counts) {
                $grace = (int) settings()->get('membership.grace_days', 3, (int) $gymId);
                $expiringDays = (int) settings()->get('alerts.membership_expiring_days', 7, (int) $gymId);

                $this->each(Membership::where('cancel_at_period_end', true)
                    ->whereIn('status', ['active', 'trial', 'past_due', 'paused'])
                    ->where('current_period_end', '<', now()), function (Membership $m) use ($service, &$counts) {
                        $service->finalizeScheduledCancellation($m);
                        $counts['cancelled']++;
                    });

                $this->each(Membership::where('status', 'paused')->whereNotNull('resume_at')->where('resume_at', '<=', now()),
                    function (Membership $m) use ($service, &$counts) {
                        $service->resume($m);
                        $counts['resumed']++;
                    });

                $this->each(Membership::whereIn('status', ['active', 'trial'])->whereNotNull('current_period_end')
                    ->where('current_period_end', '<', now()), function (Membership $m) use ($service, &$counts) {
                        if ($m->auto_renew) {
                            $service->markPastDue($m, 'period_ended');
                            $counts['past_due']++;
                        } else {
                            $service->expire($m, 'period_ended');
                            $counts['expired']++;
                        }
                    });

                $this->each(Membership::where('status', 'past_due'), function (Membership $m) use ($service, $grace, &$counts) {
                    $since = $m->current_period_end ?? $m->past_due_at ?? $m->updated_at;
                    if ($since && $since->copy()->addDays($grace)->isPast()) {
                        $service->expire($m, 'grace_period_ended');
                        $counts['expired']++;
                    }
                });

                $this->each(Membership::expiringWithin($expiringDays)->whereNull('expiring_notified_at')->where('cancel_at_period_end', false),
                    function (Membership $m) use ($notifier, &$counts) {
                        $notifier->membership($m, 'membership.expiring');
                        $m->forceFill(['expiring_notified_at' => now()])->saveQuietly();
                        $counts['expiring_notified']++;
                    });
            });
        }

        $this->info(collect($counts)->map(fn ($v, $k) => "{$k}: {$v}")->implode(', '));

        return self::SUCCESS;
    }

    private function each($query, callable $callback): void
    {
        $query->orderBy('id')->chunkById(200, function ($memberships) use ($callback) {
            foreach ($memberships as $membership) {
                try {
                    $callback($membership);
                } catch (\Throwable $e) {
                    Log::warning('memberships:check failed for membership', ['id' => $membership->id, 'error' => $e->getMessage()]);
                }
            }
        });
    }
}
