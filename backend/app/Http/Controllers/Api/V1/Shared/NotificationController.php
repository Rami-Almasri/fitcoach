<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Communication\UpdateNotificationPreferencesRequest;
use App\Http\Resources\Communication\NotificationResource;
use App\Models\NotificationPreference;
use App\Services\Notifications\NotificationService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Notification center (in-app notifications of the authenticated user) + per-user preferences. */
class NotificationController extends ApiController
{
    public function __construct(private NotificationService $notifications)
    {
    }

    /** GET /notifications?unread=1&type=message.received&per_page=20 */
    public function index(Request $request): JsonResponse
    {
        $request->validate(['type' => ['nullable', 'string', 'max:64'], 'unread' => ['nullable', 'boolean']]);
        $perPage = max(1, min(ListQuery::MAX_PER_PAGE, (int) $request->query('per_page', ListQuery::DEFAULT_PER_PAGE)));

        $page = $request->user()->notifications()
            ->when($request->boolean('unread'), fn ($q) => $q->whereNull('read_at'))
            ->when($request->query('type'), fn ($q, $type) => $q->where('type', $type))
            ->reorder()->orderByDesc('created_at')->orderByDesc('id')
            ->paginate($perPage)->withQueryString();

        return $this->paginated($page, NotificationResource::class, [
            'unread_count' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return $this->success(['count' => $request->user()->unreadNotifications()->count()]);
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $notification = $request->user()->notifications()->whereKey($id)->firstOrFail();
        $notification->markAsRead();

        return $this->success((new NotificationResource($notification))->resolve($request), __('api.updated'));
    }

    public function readAll(Request $request): JsonResponse
    {
        $count = $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return $this->success(['updated' => $count], __('api.updated'));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $request->user()->notifications()->whereKey($id)->firstOrFail()->delete();

        return $this->noContent();
    }

    /**
     * GET /notifications/preferences — every catalogue event x channel with the user's choice.
     * `available` = the gym has the channel switched on AND a template exists for it.
     */
    public function preferences(Request $request): JsonResponse
    {
        $user = $request->user();
        $saved = NotificationPreference::query()->where('user_id', $user->id)->get()
            ->keyBy(fn ($p) => $p->event.'|'.$p->channel);

        $events = [];
        foreach ($this->notifications->events() as $event => $def) {
            if (! ($def['configurable'] ?? true)) {
                continue;
            }
            $templates = $this->notifications->templatesFor($event, $user->gym_id);
            $channels = [];
            foreach (NotificationPreference::CHANNELS as $channel) {
                if (! in_array($channel, $def['channels'] ?? NotificationPreference::CHANNELS, true)) {
                    continue;
                }
                $pref = $saved->get($event.'|'.$channel);
                $channels[] = [
                    'channel' => $channel,
                    'enabled' => $pref ? $pref->enabled : true,
                    'available' => $templates->has($channel) && $this->notifications->channelEnabled($channel, $user->gym_id),
                ];
            }
            $events[] = ['event' => $event, 'description' => $def['description'] ?? $event, 'channels' => $channels];
        }

        return $this->success(['channels' => NotificationPreference::CHANNELS, 'events' => $events]);
    }

    /** PUT /notifications/preferences {preferences: [{event, channel, enabled}]} */
    public function updatePreferences(UpdateNotificationPreferencesRequest $request): JsonResponse
    {
        $userId = $request->user()->id;
        DB::transaction(function () use ($request, $userId) {
            foreach ($request->validated('preferences') as $pref) {
                NotificationPreference::updateOrCreate(
                    ['user_id' => $userId, 'event' => $pref['event'], 'channel' => $pref['channel']],
                    ['enabled' => (bool) $pref['enabled']]
                );
            }
        });

        return $this->preferences($request);
    }
}
