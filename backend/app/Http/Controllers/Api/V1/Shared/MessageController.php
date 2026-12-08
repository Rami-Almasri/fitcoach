<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Communication\SendMessageRequest;
use App\Http\Resources\Communication\MessageResource;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Services\Communication\MessagingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MessageController extends ApiController
{
    public const DEFAULT_LIMIT = 30;

    public const MAX_LIMIT = 100;

    public function __construct(private MessagingService $messaging)
    {
    }

    /**
     * GET /conversations/{c}/messages — newest first, cursor based:
     *   ?before_id=X  older messages (scroll back)      ?after_id=X  newer messages (polling)
     *   ?limit=30 (max 100). meta: {has_more, oldest_id, newest_id, limit}
     */
    public function index(Request $request, int $conversationId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        abort_unless($this->messaging->participant($conversation, $request->user()), 404);
        $request->validate([
            'before_id' => ['nullable', 'integer', 'min:1'],
            'after_id' => ['nullable', 'integer', 'min:0'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_LIMIT],
        ]);
        $limit = (int) $request->query('limit', self::DEFAULT_LIMIT);

        $query = Message::withTrashed()
            ->where('conversation_id', $conversation->id)
            ->with(['sender:id,name,first_name,last_name,avatar_path', 'attachments.media']);

        if ($request->filled('after_id')) {
            // Oldest-first slice after the cursor (no gaps when polling), returned newest-first.
            $rows = $query->where('id', '>', (int) $request->query('after_id'))->orderBy('id')->limit($limit + 1)->get();
            $hasMore = $rows->count() > $limit;
            $rows = $rows->take($limit)->reverse()->values();
        } else {
            if ($request->filled('before_id')) {
                $query->where('id', '<', (int) $request->query('before_id'));
            }
            $rows = $query->orderByDesc('id')->limit($limit + 1)->get();
            $hasMore = $rows->count() > $limit;
            $rows = $rows->take($limit)->values();
        }

        return $this->success(MessageResource::collection($rows)->resolve($request), null, 200, ['meta' => [
            'has_more' => $hasMore,
            'oldest_id' => $rows->last()?->id,
            'newest_id' => $rows->first()?->id,
            'limit' => $limit,
        ]]);
    }

    /** POST /conversations/{c}/messages (multipart: body, attachments[] up to 5 images/PDF). */
    public function store(SendMessageRequest $request, int $conversationId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        $me = $request->user();
        abort_unless($this->messaging->participant($conversation, $me), 404);
        if ($conversation->isDirect()) {
            // Relationship may have changed (e.g. coach reassigned) since the conversation started.
            $otherId = $conversation->participants()->where('user_id', '!=', $me->id)->value('user_id');
            $other = $otherId ? User::query()->find($otherId) : null;
            abort_unless($other && $this->messaging->canMessage($me, $other), 403);
        }

        $message = $this->messaging->send($conversation, $me, $request->validated('body'), $request->file('attachments', []));

        return $this->created((new MessageResource($message))->resolve($request));
    }

    /** PUT /messages/{message} {body} — own, non-deleted text messages only. */
    public function update(Request $request, int $messageId): JsonResponse
    {
        $message = Message::query()->findOrFail($messageId);
        $this->ownOrFail($request->user(), $message);
        abort_if($message->type === 'system', 403);
        $data = $request->validate(['body' => ['required', 'string', 'max:'.Message::MAX_BODY]]);
        $message = $this->messaging->edit($message, $data['body']);
        $message->load(['sender:id,name,first_name,last_name,avatar_path', 'attachments.media']);

        return $this->success((new MessageResource($message))->resolve($request), __('api.updated'));
    }

    /** DELETE /messages/{message} — soft delete; the message stays in the timeline as "deleted". */
    public function destroy(Request $request, int $messageId): JsonResponse
    {
        $message = Message::query()->findOrFail($messageId);
        $this->ownOrFail($request->user(), $message);
        $message->delete();

        return $this->noContent();
    }

    /** GET /messages/unread-count */
    public function unreadCount(Request $request): JsonResponse
    {
        return $this->success(['count' => $this->messaging->unreadTotal($request->user())]);
    }

    private function ownOrFail(User $user, Message $message): void
    {
        // Non-participants get 404 (do not reveal), participants editing others' messages get 403.
        $conversation = Conversation::query()->find($message->conversation_id);
        abort_unless($conversation && $this->messaging->participant($conversation, $user), 404);
        abort_unless($message->sender_id === $user->id, 403);
    }
}
