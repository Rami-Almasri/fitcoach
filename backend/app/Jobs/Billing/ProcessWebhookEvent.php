<?php

namespace App\Jobs\Billing;

use App\Services\Billing\WebhookService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/** Processes a stored webhook_events row idempotently (see WebhookService::process). */
class ProcessWebhookEvent implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 5;

    public array $backoff = [10, 60, 300, 900];

    public function __construct(public int $webhookEventId)
    {
    }

    public function handle(WebhookService $service): void
    {
        $service->process($this->webhookEventId);
    }
}
