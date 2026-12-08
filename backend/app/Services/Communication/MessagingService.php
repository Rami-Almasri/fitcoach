<?php

namespace App\Services\Communication;

use App\Events\MessageSent;
use App\Models\Coach;
use App\Models\Conversation;
use App\Models\ConversationParticipant;
use App\Models\Message;
use App\Models\MessageAttachment;
use App\Models\Player;
use App\Models\Role;
use App\Models\User;
use App\Services\Media\MediaService;
use App\Services\Notifications\NotificationService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Messaging rules (all within ONE gym; users must hold `messages.use`):
 *  - staff (portal.coach or portal.admin) ↔ staff: allowed;
 *  - staff → player: only players the staff member can access (assigned coach, or players.view_all);
 *  - player → staff: their assigned coach, or staff with players.view_all;
 *  - player ↔ player: never.
 */
class MessagingService
{
    public const NOTIFY_THROTTLE_SECONDS = 300;

    public function __construct(private MediaService $media, private NotificationService $notifications)
    {
    }

    // ---- Access rules ----------------------------------------------------------------------

    public function isStaff(User $user): bool
    {
        return $user->can('portal.coach') || $user->can('portal.admin');
    }

    public function canMessage(User $from, User $to): bool
    {
        if ($from->id === $to->id || ! $from->gym_id || $from->gym_id !== $to->gym_id) {
            return false;
        }
        if (! $to->isActive() || ! $from->can('messages.use') || ! $to->can('messages.use')) {
            return false;
        }
        $fromStaff = $this->isStaff($from);
        $toStaff = $this->isStaff($to);

        if ($fromStaff && $toStaff) {
            return true;
        }
        if ($fromStaff) {
            $player = Player::query()->where('user_id', $to->id)->first();
            $from->loadMissing('coach');

            return $player !== null && $player->isAccessibleBy($from);
        }
        if ($toStaff) {
            $player = Player::query()->where('user_id', $from->id)->first();
            if (! $player) {
                return false;
            }
            $coachUserId = $player->coach_id ? Coach::query()->whereKey($player->coach_id)->value('user_id') : null;

            return $coachUserId === $to->id || $to->can('players.view_all');
        }

        return false;
    }

    /** Users the given user may start a conversation with (bounded, used by the contacts endpoint). */
    public function contactsQuery(User $me): Builder
    {
        $gymId = $me->gym_id;
        $base = User::query()->where('gym_id', $gymId)->where('status', User::STATUS_ACTIVE)->where('id', '!=', $me->id);
        if (! $gymId || ! $me->can('messages.use')) {
            return $base->whereRaw('1 = 0');
        }
        $messagingUsers = $this->userIdsWithPermissions($gymId, ['messages.use']);

        if ($this->isStaff($me)) {
            $staff = $this->userIdsWithPermissions($gymId, ['messages.use'], ['portal.coach', 'portal.admin']);
            $me->loadMissing('coach');
            $players = Player::query()->accessibleBy($me)->pluck('user_id')->intersect($messagingUsers);
            $ids = $staff->merge($players);
        } else {
            $player = Player::query()->where('user_id', $me->id)->first();
            $ids = collect();
            if ($player) {
                $coachUserId = $player->coach_id ? Coach::query()->whereKey($player->coach_id)->value('user_id') : null;
                $staffAll = $this->userIdsWithPermissions($gymId, ['messages.use', 'players.view_all'], ['portal.coach', 'portal.admin']);
                $ids = $staffAll->when($coachUserId && $messagingUsers->contains($coachUserId), fn ($c) => $c->push($coachUserId));
            }
        }

        return $base->whereIn('id', $ids->unique()->values()->all());
    }

    /**
     * User ids (in a gym) whose roles grant ALL of $all and at least one of $any.
     *
     * @return Collection<int,int>
     */
    public function userIdsWithPermissions(int $gymId, array $all, array $any = []): Collection
    {
        $roles = Role::query()->where('gym_id', $gymId);
        foreach ($all as $permission) {
            $roles->whereHas('permissions', fn ($q) => $q->where('name', $permission));
        }
        if ($any) {
            $roles->whereHas('permissions', fn ($q) => $q->whereIn('name', $any));
        }
        $roleIds = $roles->pluck('id');
        if ($roleIds->isEmpty()) {
            return collect();
        }

        return DB::table(config('permission.table_names.model_has_roles'))
            ->where('model_type', (new User)->getMorphClass())
            ->whereIn('role_id', $roleIds)
            ->pluck('model_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();
    }

    public function participant(Conversation $conversation, User $user): ?ConversationParticipant
    {
        return ConversationParticipant::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->first();
    }

    // ---- Conversations ---------------------------------------------------------------------

    /** @return array{0: Conversation, 1: bool} [conversation, created] */
    public function findOrCreateDirect(User $me, User $other): array
    {
        $key = Conversation::directKey($me->id, $other->id);
        $existing = Conversation::query()->where('type', Conversation::TYPE_DIRECT)->where('direct_key', $key)->first();
        if ($existing) {
            $this->ensureParticipants($existing, [$me->id, $other->id]);

            return [$existing, false];
        }

        try {
            $conversation = DB::transaction(function () use ($me, $other, $key) {
                $conversation = Conversation::create([
                    'type' => Conversation::TYPE_DIRECT,
                    'created_by' => $me->id,
                    'direct_key' => $key,
                ]);
                foreach ([$me->id, $other->id] as $userId) {
                    $conversation->participants()->create([
                        'user_id' => $userId, 'role' => ConversationParticipant::ROLE_MEMBER, 'joined_at' => now(),
                    ]);
                }

                return $conversation;
            });

            return [$conversation, true];
        } catch (QueryException $e) {
            // Concurrent creation hit the unique (gym_id, direct_key) index → return the winner.
            $existing = Conversation::query()->where('direct_key', $key)->first();
            if (! $existing) {
                throw $e;
            }

            return [$existing, false];
        }
    }

    /** @param array<int,int> $userIds */
    public function createGroup(User $me, string $title, array $userIds): Conversation
    {
        $users = $this->validateMessageableUsers($me, $userIds);

        return DB::transaction(function () use ($me, $title, $users) {
            $conversation = Conversation::create([
                'type' => Conversation::TYPE_GROUP,
                'title' => $title,
                'created_by' => $me->id,
            ]);
            $conversation->participants()->create(['user_id' => $me->id, 'role' => ConversationParticipant::ROLE_ADMIN, 'joined_at' => now()]);
            foreach ($users as $user) {
                $conversation->participants()->create(['user_id' => $user->id, 'role' => ConversationParticipant::ROLE_MEMBER, 'joined_at' => now()]);
            }

            return $conversation;
        });
    }

    /** @param array<int,int> $userIds */
    public function addParticipants(Conversation $conversation, User $me, array $userIds): void
    {
        $users = $this->validateMessageableUsers($me, $userIds);
        $this->ensureParticipants($conversation, $users->pluck('id')->all());
    }

    public function removeParticipant(Conversation $conversation, int $userId): void
    {
        ConversationParticipant::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $userId)
            ->update(['left_at' => now()]);
    }

    /** @return Collection<int,User> */
    private function validateMessageableUsers(User $me, array $userIds): Collection
    {
        $userIds = array_values(array_unique(array_map('intval', $userIds)));
        $users = User::query()->where('gym_id', $me->gym_id)->whereIn('id', $userIds)->get();
        $invalid = array_diff($userIds, $users->pluck('id')->all());
        foreach ($users as $user) {
            if (! $this->canMessage($me, $user)) {
                $invalid[] = $user->id;
            }
        }
        if ($invalid) {
            throw ValidationException::withMessages(['user_ids' => [__('validation.exists', ['attribute' => 'user ids'])]]);
        }

        return $users;
    }

    /** @param array<int,int> $userIds */
    private function ensureParticipants(Conversation $conversation, array $userIds): void
    {
        foreach ($userIds as $userId) {
            $row = ConversationParticipant::query()->firstOrNew(['conversation_id' => $conversation->id, 'user_id' => $userId]);
            if (! $row->exists || $row->left_at !== null) {
                $row->fill(['role' => $row->role ?? ConversationParticipant::ROLE_MEMBER, 'joined_at' => now(), 'left_at' => null])->save();
            }
        }
    }

    // ---- Messages --------------------------------------------------------------------------

    /** @param array<int,UploadedFile> $files */
    public function send(Conversation $conversation, User $sender, ?string $body, array $files = []): Message
    {
        $body = $this->cleanBody($body);
        if (($body === null || $body === '') && empty($files)) {
            throw ValidationException::withMessages(['body' => [__('validation.required', ['attribute' => 'body'])]]);
        }

        $message = DB::transaction(function () use ($conversation, $sender, $body, $files) {
            $message = Message::create([
                'conversation_id' => $conversation->id,
                'sender_id' => $sender->id,
                'body' => $body,
                'type' => 'text',
            ]);

            $kinds = [];
            foreach (array_values($files) as $i => $file) {
                $media = $this->media->store($file, 'messages', $message, true);
                MessageAttachment::create(['message_id' => $message->id, 'media_id' => $media->id, 'sort_order' => $i]);
                $kinds[] = $media->kind;
            }
            if ($kinds) {
                $message->type = collect($kinds)->every(fn ($k) => $k === 'image') ? 'image' : 'file';
                $message->save();
            }

            $conversation->forceFill(['last_message_at' => $message->created_at])->save();
            ConversationParticipant::query()
                ->where('conversation_id', $conversation->id)
                ->where('user_id', $sender->id)
                ->update(['last_read_message_id' => $message->id, 'last_read_at' => now()]);

            return $message;
        });

        $message->load(['sender:id,name,first_name,last_name,avatar_path', 'attachments.media']);
        $recipients = User::query()
            ->whereIn('id', ConversationParticipant::query()
                ->where('conversation_id', $conversation->id)
                ->whereNull('left_at')
                ->where('user_id', '!=', $sender->id)
                ->where('muted', false)
                ->select('user_id'))
            ->get();

        DB::afterCommit(function () use ($message, $conversation, $sender, $recipients) {
            event(new MessageSent($message, $recipients->pluck('id')->all()));

            $preview = $message->body !== null && $message->body !== ''
                ? Str::limit($message->body, 120)
                : $message->attachments->map(fn ($a) => $a->media?->original_name)->filter()->implode(', ');
            $this->notifications->notifyThrottled($recipients, 'message.received', [
                'sender_name' => $sender->name,
                'conversation_title' => $conversation->isDirect() ? $sender->name : (string) $conversation->title,
                'message_preview' => $preview,
                'conversation_id' => (string) $conversation->id,
            ], ['conversation_id' => $conversation->id, 'message_id' => $message->id], 'conversation:'.$conversation->id, self::NOTIFY_THROTTLE_SECONDS);
        });

        return $message;
    }

    public function edit(Message $message, string $body): Message
    {
        $body = $this->cleanBody($body);
        if ($body === null || $body === '') {
            throw ValidationException::withMessages(['body' => [__('validation.required', ['attribute' => 'body'])]]);
        }
        $message->forceFill(['body' => $body, 'edited_at' => now()])->save();

        return $message;
    }

    public function markRead(Conversation $conversation, User $user, int $messageId): ConversationParticipant
    {
        $participant = $this->participant($conversation, $user);
        if ($messageId > (int) $participant->last_read_message_id) {
            $participant->forceFill(['last_read_message_id' => $messageId, 'last_read_at' => now()])->save();
        }

        return $participant;
    }

    public function unreadTotal(User $user): int
    {
        return (int) DB::table('messages as m')
            ->join('conversation_participants as p', 'p.conversation_id', '=', 'm.conversation_id')
            ->where('p.user_id', $user->id)
            ->whereNull('p.left_at')
            ->where('m.gym_id', $user->gym_id)
            ->whereNull('m.deleted_at')
            ->where(fn ($q) => $q->whereNull('m.sender_id')->orWhere('m.sender_id', '!=', $user->id))
            ->whereRaw('m.id > COALESCE(p.last_read_message_id, 0)')
            ->count();
    }

    /** Plain text only: strip NUL/control characters (keep newlines and tabs), trim, cap length. */
    private function cleanBody(?string $body): ?string
    {
        if ($body === null) {
            return null;
        }
        $body = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $body) ?? '';

        return Str::limit(trim($body), Message::MAX_BODY, '');
    }
}
