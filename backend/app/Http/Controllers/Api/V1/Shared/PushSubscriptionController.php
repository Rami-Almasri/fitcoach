<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Contracts\PushProvider;
use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Communication\PushSubscriptionRequest;
use App\Models\PushSubscription;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/** Device registration for push notifications (Web Push / FCM / APNs). */
class PushSubscriptionController extends ApiController
{
    /** GET /push/config — whether push is on for this gym and the public VAPID key for browsers. */
    public function config(Request $request, PushProvider $provider): JsonResponse
    {
        return $this->success([
            'enabled' => (bool) settings()->get('notifications.push_enabled', false, $request->user()->gym_id),
            'provider_configured' => $provider->isConfigured(),
            'vapid_public_key' => config('fitcoach_push.vapid_public_key'),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $items = PushSubscription::query()->where('user_id', $request->user()->id)->latest('id')->limit(50)->get()
            ->map(fn ($s) => $this->present($s));

        return $this->success($items);
    }

    /** POST /push/subscriptions — upsert by (type, endpoint); re-registering moves the device to the current user. */
    public function store(PushSubscriptionRequest $request): JsonResponse
    {
        $data = $request->validated();
        $hash = PushSubscription::hashFor($data['type'], $data['endpoint']);
        $subscription = PushSubscription::query()->firstOrNew(['endpoint_hash' => $hash]);
        $created = ! $subscription->exists;
        $subscription->fill([
            'user_id' => $request->user()->id,
            'type' => $data['type'],
            'endpoint' => $data['endpoint'],
            'keys' => $data['keys'] ?? null,
            'device_name' => $data['device_name'] ?? null,
            'user_agent' => Str::limit((string) $request->userAgent(), 250, ''),
            'last_used_at' => now(),
        ])->save();

        return $created ? $this->created($this->present($subscription)) : $this->success($this->present($subscription));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        PushSubscription::query()->where('user_id', $request->user()->id)->whereKey($id)->firstOrFail()->delete();

        return $this->noContent();
    }

    /** POST /push/unsubscribe {type, endpoint} — for clients that only know their endpoint/token. */
    public function unsubscribe(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:'.implode(',', PushSubscription::TYPES)],
            'endpoint' => ['required', 'string', 'max:2048'],
        ]);
        PushSubscription::query()
            ->where('user_id', $request->user()->id)
            ->where('endpoint_hash', PushSubscription::hashFor($data['type'], $data['endpoint']))
            ->delete();

        return $this->noContent();
    }

    private function present(PushSubscription $s): array
    {
        return [
            'id' => $s->id,
            'type' => $s->type,
            'device_name' => $s->device_name,
            'last_used_at' => $s->last_used_at?->toIso8601String(),
            'created_at' => $s->created_at?->toIso8601String(),
        ];
    }
}
