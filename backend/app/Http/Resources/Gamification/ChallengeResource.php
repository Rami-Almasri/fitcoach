<?php

namespace App\Http\Resources\Gamification;

use App\Http\Resources\Billing\PlayerSummary;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Challenge
 * Optional extra attributes set by controllers: participants_count (withCount), my_participation (ChallengeParticipant|null).
 */
class ChallengeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $staff = $request->is('api/v1/admin/*') || $request->is('api/v1/coach/*');
        $mine = $this->resource->relationLoaded('myParticipation') ? $this->resource->getRelation('myParticipation') : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'cover_image_url' => $this->coverUrl(),
            'metric' => $this->metric,
            'target_value' => (float) $this->target_value,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'points_reward' => $this->points_reward,
            'visibility' => $this->visibility,
            'max_participants' => $this->max_participants,
            'status' => $this->status,
            'is_open' => $this->status === 'active' && $this->ends_at && $this->ends_at->isFuture(),
            'participants_count' => $this->when(isset($this->participants_count), fn () => (int) $this->participants_count),
            'creator' => $this->whenLoaded('creator', fn () => $this->creator ? ['id' => $this->creator->id, 'name' => $this->creator->name] : null),
            'coach_id' => $this->coach_id,
            'my_participation' => $this->when($this->resource->relationLoaded('myParticipation'), fn () => $mine ? [
                'joined_at' => $mine->joined_at?->toIso8601String(),
                'invited_at' => $mine->invited_at?->toIso8601String(),
                'progress' => (float) $mine->progress,
                'percent' => (float) $this->target_value > 0 ? (int) min(100, floor((float) $mine->progress / (float) $this->target_value * 100)) : 0,
                'completed_at' => $mine->completed_at?->toIso8601String(),
                'rank' => $mine->rank,
            ] : null),
            'top_participants' => $this->whenLoaded('participants', fn () => $this->participants->map(fn ($p) => [
                'player_id' => $p->player_id,
                'display_name' => $p->relationLoaded('player') && $p->player?->relationLoaded('user')
                    ? ($staff ? $p->player->user?->name : PlayerSummary::displayName($p->player->user?->first_name, $p->player->user?->last_name))
                    : null,
                'progress' => (float) $p->progress,
                'rank' => $p->rank,
                'completed_at' => $p->completed_at?->toIso8601String(),
                'joined_at' => $p->joined_at?->toIso8601String(),
            ])->values()),
            $this->mergeWhen($staff, fn () => [
                'translations' => ['name' => $this->getTranslations('name'), 'description' => $this->getTranslations('description')],
                'finalized_at' => $this->finalized_at?->toIso8601String(),
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
