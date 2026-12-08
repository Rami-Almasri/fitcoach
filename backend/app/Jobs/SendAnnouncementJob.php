<?php

namespace App\Jobs;

use App\Models\Announcement;
use App\Services\Communication\AnnouncementService;
use App\Services\Notifications\NotificationService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/** Delivers an announcement through the `announcement` template, chunking recipients. */
class SendAnnouncementJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public const CHUNK = 200;

    public int $tries = 3;

    public int $timeout = 600;

    public function __construct(public int $announcementId, public int $gymId)
    {
    }

    public function handle(TenantContext $tenant, AnnouncementService $service, NotificationService $notifications): void
    {
        $tenant->runAs($this->gymId, function () use ($service, $notifications) {
            $announcement = Announcement::query()->with('author:id,name')->find($this->announcementId);
            if (! $announcement || $announcement->status !== Announcement::STATUS_SENDING) {
                return;
            }

            $vars = [
                'title' => $announcement->title,
                'body' => $announcement->body,
                'author_name' => $announcement->author?->name ?? '',
                'announcement_id' => (string) $announcement->id,
            ];
            $meta = ['announcement_id' => $announcement->id];
            $sent = 0;

            $service->recipientsQuery($announcement)
                ->select('users.*')
                ->chunkById(self::CHUNK, function ($users) use ($notifications, $vars, $meta, &$sent) {
                    $notifications->notify($users, 'announcement', $vars, $meta);
                    $sent += $users->count();
                }, 'users.id', 'id');

            $announcement->forceFill([
                'status' => Announcement::STATUS_SENT,
                'sent_at' => now(),
                'recipients_count' => $sent,
            ])->save();
        });
    }
}
