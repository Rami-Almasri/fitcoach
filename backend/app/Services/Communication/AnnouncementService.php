<?php

namespace App\Services\Communication;

use App\Jobs\SendAnnouncementJob;
use App\Models\Announcement;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class AnnouncementService
{
    /** Active users of the announcement's gym matching its audience. */
    public function recipientsQuery(Announcement $announcement): Builder
    {
        $query = User::query()
            ->where('users.gym_id', $announcement->gym_id)
            ->where('users.status', User::STATUS_ACTIVE);

        return match ($announcement->audience) {
            'players' => $query->whereIn('users.id', DB::table('players')->where('gym_id', $announcement->gym_id)->whereNull('deleted_at')->select('user_id')),
            'coaches' => $query->whereIn('users.id', DB::table('coaches')->where('gym_id', $announcement->gym_id)->whereNull('deleted_at')->select('user_id')),
            'role' => $query->whereIn('users.id', DB::table(config('permission.table_names.model_has_roles'))
                ->where('role_id', $announcement->role_id)
                ->where('model_type', (new User)->getMorphClass())
                ->select('model_id')),
            'custom' => $query->whereIn('users.id', array_map('intval', $announcement->user_ids ?? [])),
            default => $query,
        };
    }

    public function recipientsCount(Announcement $announcement): int
    {
        return $this->recipientsQuery($announcement)->count();
    }

    /** Atomically claims a draft/scheduled announcement and queues delivery. Returns false if already sent/sending. */
    public function sendNow(Announcement $announcement): bool
    {
        $claimed = Announcement::withoutGymScope()
            ->whereKey($announcement->id)
            ->whereIn('status', [Announcement::STATUS_DRAFT, Announcement::STATUS_SCHEDULED])
            ->update(['status' => Announcement::STATUS_SENDING, 'updated_at' => now()]);
        if (! $claimed) {
            return false;
        }
        $announcement->status = Announcement::STATUS_SENDING;

        SendAnnouncementJob::dispatch($announcement->id, $announcement->gym_id)->afterCommit();

        return true;
    }

    /** Called by the scheduler: claims and queues every due scheduled announcement (all gyms). */
    public function dispatchDue(): int
    {
        $count = 0;
        Announcement::withoutGymScope()
            ->where('status', Announcement::STATUS_SCHEDULED)
            ->where('scheduled_at', '<=', now())
            ->orderBy('id')
            ->limit(500)
            ->get()
            ->each(function (Announcement $a) use (&$count) {
                if ($this->sendNow($a)) {
                    $count++;
                }
            });

        return $count;
    }
}
