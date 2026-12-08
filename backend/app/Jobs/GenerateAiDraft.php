<?php

namespace App\Jobs;

use App\Models\AiDraft;
use App\Services\AI\AiDraftService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class GenerateAiDraft implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public int $timeout = 180;

    public function __construct(public int $draftId)
    {
    }

    public function handle(AiDraftService $service): void
    {
        $draft = AiDraft::withoutGymScope()->find($this->draftId);
        if (! $draft || $draft->status !== 'pending') {
            return;
        }
        tenant()->runAs($draft->gym_id, fn () => $service->generate($draft));
    }

    public function failed(\Throwable $e): void
    {
        AiDraft::withoutGymScope()->whereKey($this->draftId)->where('status', 'pending')
            ->update(['status' => 'failed', 'error' => 'Generation failed.']);
    }
}
