<?php

namespace App\Events;

use App\Models\Message;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Dispatched after a chat message is stored (after commit).
 *
 * Broadcast-ready: it implements ShouldBroadcastNow, but broadcastWhen() only allows broadcasting when a real
 * broadcaster is configured (BROADCAST_CONNECTION not null/log). Otherwise it behaves as a plain domain event
 * (listeners still run). To enable realtime: install Laravel Reverb (`php artisan install:broadcasting`),
 * set BROADCAST_CONNECTION=reverb and authorize `conversation.{id}` in routes/channels.php for participants.
 */
class MessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /** @param array<int,int> $recipientIds active participants other than the sender */
    public function __construct(public Message $message, public array $recipientIds = [])
    {
    }

    public static function broadcastingEnabled(): bool
    {
        return ! in_array(config('broadcasting.default'), [null, '', 'null', 'log'], true);
    }

    public function broadcastWhen(): bool
    {
        return self::broadcastingEnabled();
    }

    /** @return array<int, PrivateChannel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('conversation.'.$this->message->conversation_id)];
    }

    public function broadcastAs(): string
    {
        return 'message.sent';
    }

    public function broadcastWith(): array
    {
        // Minimal payload: clients fetch the full message via GET /conversations/{id}/messages?after_id=…
        return [
            'id' => $this->message->id,
            'conversation_id' => $this->message->conversation_id,
            'sender_id' => $this->message->sender_id,
            'type' => $this->message->type,
            'created_at' => $this->message->created_at?->toIso8601String(),
        ];
    }
}
