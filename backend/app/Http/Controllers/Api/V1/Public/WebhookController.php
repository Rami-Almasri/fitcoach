<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Services\Billing\Gateways\GatewayManager;
use App\Services\Billing\Gateways\InvalidWebhookSignature;
use App\Services\Billing\WebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** POST /webhooks/{provider} — unauthenticated, signature-verified, rate-limited. */
class WebhookController extends ApiController
{
    public function __invoke(Request $request, string $provider, GatewayManager $gateways, WebhookService $webhooks): JsonResponse
    {
        if ($provider === 'manual' || ! $gateways->has($provider) || ! isset(WebhookService::HANDLERS[$provider])) {
            return $this->error(__('api.not_found'), 404);
        }

        try {
            [$event, $duplicate] = $webhooks->receive($provider, $request);
        } catch (InvalidWebhookSignature) {
            return $this->error(__('billing.webhook_invalid'), 400);
        }

        return $this->success(['id' => $event->id, 'status' => $event->fresh()->status, 'duplicate' => $duplicate],
            $duplicate ? __('billing.webhook_duplicate') : __('billing.webhook_received'));
    }
}
