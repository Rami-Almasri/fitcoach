<?php

namespace App\Http\Resources\Communication;

use App\Models\NotificationTemplate;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Optional attribute `has_override` (platform rows) is computed by the controller.
 *
 * @mixin NotificationTemplate
 */
class NotificationTemplateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'event' => $this->event,
            'channel' => $this->channel,
            'scope' => $this->gym_id === null ? 'platform' : 'gym',
            'is_override' => $this->gym_id !== null,
            'has_override' => (bool) ($this->getAttribute('has_override') ?? false),
            'editable' => $user ? $this->isEditableBy($user) : false,
            'title' => $this->title,
            'body' => $this->body,
            'action_url' => $this->action_url,
            'variables' => $this->variables ?? [],
            'is_active' => $this->is_active,
            'translations' => [
                'title' => $this->getTranslations('title'),
                'body' => $this->getTranslations('body'),
            ],
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
