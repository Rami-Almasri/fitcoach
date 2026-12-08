<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Communication\StoreGroupConversationRequest;
use App\Http\Resources\Communication\ContactResource;
use App\Http\Resources\Communication\ConversationResource;
use App\Models\Conversation;
use App\Models\ConversationParticipant;
use App\Models\Message;
use App\Models\User;
use App\Services\Communication\MessagingService;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ConversationController extends ApiController
{
    private const USER_COLUMNS = 'user:id,gym_id,name,first_name,last_name,avatar_path';

    public function __construct(private MessagingService $messaging)
    {
    }

    /** GET /conversations — my conversations, most recent activity first. ?search= matches participant names / title. */
    public function index(Request $request): JsonResponse
    {
        $query = $this->listQuery($request->user());

        $term = trim((string) $request->query('search', ''));
        if ($term !== '') {
            $like = '%'.addcslashes(Str::limit($term, 100, ''), '%_\\').'%';
            $uid = $request->user()->id;
            $query->where(fn (Builder $q) => $q->where('conversations.title', 'like', $like)
                ->orWhereHas('activeParticipants', fn (Builder $p) => $p->where('user_id', '!=', $uid)
                    ->whereHas('user', fn (Builder $u) => $u->where('name', 'like', $like))));
        }
        if ($request->query('type') && in_array($request->query('type'), [Conversation::TYPE_DIRECT, Conversation::TYPE_GROUP], true)) {
            $query->where('conversations.type', $request->query('type'));
        }

        $perPage = max(1, min(ListQuery::MAX_PER_PAGE, (int) $request->query('per_page', ListQuery::DEFAULT_PER_PAGE)));
        $page = $query->orderByRaw('conversations.last_message_at IS NULL')
            ->orderByDesc('conversations.last_message_at')
            ->orderByDesc('conversations.id')
            ->paginate($perPage)->withQueryString();

        return $this->paginated($page, ConversationResource::class);
    }

    /** POST /conversations {user_id} — returns the existing direct conversation or creates it (idempotent). */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['user_id' => ['required', 'integer']]);
        $me = $request->user();
        $other = User::query()->where('gym_id', $me->gym_id)->find($data['user_id']);
        if (! $other || $other->id === $me->id) {
            return $this->error(__('api.validation_failed'), 422, ['user_id' => [__('validation.exists', ['attribute' => 'user id'])]]);
        }
        abort_unless($this->messaging->canMessage($me, $other), 403);

        [$conversation, $created] = $this->messaging->findOrCreateDirect($me, $other);
        $payload = $this->resource($conversation, $me);

        return $created ? $this->created($payload) : $this->success($payload);
    }

    /** POST /conversations/group {title, user_ids[]} — staff only. */
    public function storeGroup(StoreGroupConversationRequest $request): JsonResponse
    {
        $me = $request->user();
        abort_unless($this->messaging->isStaff($me), 403);
        $conversation = $this->messaging->createGroup($me, $request->validated('title'), $request->validated('user_ids'));

        return $this->created($this->resource($conversation, $me));
    }

    public function show(Request $request, int $conversationId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        $this->participantOrFail($conversation, $request->user());

        return $this->success($this->resource($conversation, $request->user()));
    }

    /** PATCH /conversations/{c} {title} — group admins only. */
    public function update(Request $request, int $conversationId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        $this->groupAdminOrFail($conversation, $request->user());
        $data = $request->validate(['title' => ['required', 'string', 'max:150']]);
        $conversation->update(['title' => $data['title']]);

        return $this->success($this->resource($conversation, $request->user()), __('api.updated'));
    }

    /** POST /conversations/{c}/participants {user_ids[]} — group admins only. */
    public function addParticipants(Request $request, int $conversationId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        $this->groupAdminOrFail($conversation, $request->user());
        $data = $request->validate(['user_ids' => ['required', 'array', 'min:1', 'max:100'], 'user_ids.*' => ['integer', 'distinct']]);
        $this->messaging->addParticipants($conversation, $request->user(), $data['user_ids']);

        return $this->success($this->resource($conversation, $request->user()), __('api.updated'));
    }

    /** DELETE /conversations/{c}/participants/{userId} — admin removes someone, or anyone leaves (own id). */
    public function removeParticipant(Request $request, int $conversationId, int $userId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        $me = $request->user();
        abort_if($conversation->isDirect(), 422, 'Direct conversations cannot be left.');
        $mine = $this->participantOrFail($conversation, $me);
        abort_unless($userId === $me->id || $mine->isAdmin(), 403);
        $this->messaging->removeParticipant($conversation, $userId);

        return $this->noContent();
    }

    /** POST /conversations/{c}/mute {muted: bool} — muted conversations do not notify. */
    public function mute(Request $request, int $conversationId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        $participant = $this->participantOrFail($conversation, $request->user());
        $data = $request->validate(['muted' => ['required', 'boolean']]);
        $participant->update(['muted' => $data['muted']]);

        return $this->success(['muted' => $participant->muted], __('api.updated'));
    }

    /** POST /conversations/{c}/read {message_id} — read receipt (pointer only moves forward). */
    public function read(Request $request, int $conversationId): JsonResponse
    {
        $conversation = Conversation::query()->findOrFail($conversationId);
        $me = $request->user();
        $this->participantOrFail($conversation, $me);
        $data = $request->validate(['message_id' => ['required', 'integer']]);
        $exists = Message::withTrashed()->where('conversation_id', $conversation->id)->whereKey($data['message_id'])->exists();
        if (! $exists) {
            return $this->error(__('api.validation_failed'), 422, ['message_id' => [__('validation.exists', ['attribute' => 'message id'])]]);
        }
        $participant = $this->messaging->markRead($conversation, $me, (int) $data['message_id']);

        return $this->success([
            'conversation_id' => $conversation->id,
            'last_read_message_id' => $participant->last_read_message_id,
            'last_read_at' => $participant->last_read_at?->toIso8601String(),
            'unread_total' => $this->messaging->unreadTotal($me),
        ]);
    }

    /** GET /messaging/contacts?search= — people I am allowed to message. */
    public function contacts(Request $request): JsonResponse
    {
        $query = $this->messaging->contactsQuery($request->user())
            ->select(['id', 'gym_id', 'name', 'first_name', 'last_name', 'avatar_path'])
            ->with(['coach:id,user_id', 'player:id,user_id']);
        $list = ListQuery::for($query, $request)->search(['name', 'email'])->sorts(['name'], 'name');

        return $this->paginated($list->paginate(), ContactResource::class);
    }

    // ---- helpers ----

    private function listQuery(User $user): Builder
    {
        $uid = (int) $user->id;

        return Conversation::query()
            ->join('conversation_participants as me', function ($join) use ($uid) {
                $join->on('me.conversation_id', '=', 'conversations.id')->where('me.user_id', $uid)->whereNull('me.left_at');
            })
            ->select('conversations.*', 'me.muted as my_muted', 'me.role as my_role')
            ->selectSub(
                Message::query()->selectRaw('COUNT(*)')
                    ->whereColumn('messages.conversation_id', 'conversations.id')
                    ->where(fn ($q) => $q->whereNull('messages.sender_id')->orWhere('messages.sender_id', '!=', $uid))
                    ->whereRaw('messages.id > COALESCE(me.last_read_message_id, 0)'),
                'unread_count'
            )
            ->with(['activeParticipants.'.self::USER_COLUMNS, 'lastMessage.sender:id,name']);
    }

    private function resource(Conversation $conversation, User $user): array
    {
        $fresh = $this->listQuery($user)->where('conversations.id', $conversation->id)->firstOrFail();

        return (new ConversationResource($fresh))->resolve(request());
    }

    private function participantOrFail(Conversation $conversation, User $user): ConversationParticipant
    {
        $participant = $this->messaging->participant($conversation, $user);
        abort_unless($participant !== null, 404);

        return $participant;
    }

    private function groupAdminOrFail(Conversation $conversation, User $user): ConversationParticipant
    {
        $participant = $this->participantOrFail($conversation, $user);
        abort_if($conversation->isDirect() || ! $participant->isAdmin(), 403);

        return $participant;
    }
}
