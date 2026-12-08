<?php

namespace App\Services\Billing;

use App\Jobs\Billing\ProcessWebhookEvent;
use App\Models\WebhookEvent;
use App\Services\Billing\Gateways\GatewayManager;
use App\Services\Billing\Webhooks\StripeWebhookHandler;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Inbound webhooks: verify → store (unique provider+event_id) → queue processing.
 * Duplicate deliveries are a 200 no-op (unless the earlier attempt failed, then it is retried).
 */
class WebhookService
{
    /** provider => handler class */
    public const HANDLERS = [
        'stripe' => StripeWebhookHandler::class,
    ];

    public function __construct(private GatewayManager $gateways)
    {
    }

    /** @return array{0: WebhookEvent, 1: bool}  [stored event, duplicate] */
    public function receive(string $provider, Request $request): array
    {
        $event = $this->gateways->driver($provider)->verifyWebhook($request); // throws InvalidWebhookSignature

        $attributes = [
            'provider' => $provider,
            'event_id' => $event->id,
            'type' => mb_substr($event->type, 0, 100),
            'payload_hash' => hash('sha256', $request->getContent()),
            'payload' => $this->scrub($event->raw),
            'gym_id' => $event->gymId && DB::table('gyms')->where('id', $event->gymId)->exists() ? $event->gymId : null,
            'status' => 'received',
        ];

        try {
            $stored = WebhookEvent::create($attributes);
        } catch (QueryException $e) {
            $existing = WebhookEvent::where('provider', $provider)->where('event_id', $event->id)->first();
            if (! $existing) {
                throw $e;
            }
            if ($existing->status === 'failed') {
                ProcessWebhookEvent::dispatch($existing->id);
            }

            return [$existing, true];
        }

        ProcessWebhookEvent::dispatch($stored->id);

        return [$stored, false];
    }

    /** Process a stored event exactly once (row lock + status check). */
    public function process(int $webhookEventId): void
    {
        $handlerClass = null;
        $event = null;

        DB::transaction(function () use ($webhookEventId, &$handlerClass, &$event) {
            $row = WebhookEvent::whereKey($webhookEventId)->lockForUpdate()->first();
            if (! $row || in_array($row->status, ['processed', 'ignored'], true)) {
                return;
            }
            $row->increment('attempts');
            $handlerClass = self::HANDLERS[$row->provider] ?? null;
            if (! $handlerClass) {
                $row->forceFill(['status' => 'ignored', 'processed_at' => now(), 'error' => 'No handler'])->save();

                return;
            }

            try {
                $parsed = $this->gateways->driver($row->provider)->parseEvent($row->payload ?? []);
                $outcome = app($handlerClass)->handle($parsed); // 'processed' | 'ignored'
                $row->forceFill(['status' => $outcome, 'processed_at' => now(), 'error' => null])->save();
            } catch (\Throwable $e) {
                Log::error('Webhook processing failed', ['id' => $row->id, 'type' => $row->type, 'error' => $e->getMessage()]);
                $row->forceFill(['status' => 'failed', 'error' => mb_substr($e->getMessage(), 0, 2000)])->save();
            }
            $event = $row;
        });
    }

    private function scrub(array $payload): array
    {
        $keys = config('billing.webhook_scrub_keys', []);
        foreach ($payload as $key => $value) {
            if (is_string($key) && in_array($key, $keys, true)) {
                $payload[$key] = '[scrubbed]';
            } elseif (is_array($value)) {
                $payload[$key] = $this->scrub($value);
            }
        }

        return $payload;
    }
}
