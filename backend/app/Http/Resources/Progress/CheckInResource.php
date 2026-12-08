<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CheckInResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $form = $this->relationLoaded('form') ? $this->form : null;
        $answers = $this->relationLoaded('answers') ? $this->answers->keyBy('question_id') : null;
        $staff = $request->is('api/v1/coach/*');

        return [
            'id' => $this->id,
            'status' => $this->status,
            'due_at' => $this->due_at?->toIso8601String(),
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'coach_feedback' => $this->coach_feedback,
            'is_open' => $this->isOpen(),
            'player' => $this->whenLoaded('player', fn () => [
                'id' => $this->player->id,
                'name' => $this->player->relationLoaded('user') ? $this->player->user?->name : null,
                'avatar_url' => $this->player->relationLoaded('user') ? $this->player->user?->avatar_url : null,
            ]),
            'form' => $form ? [
                'id' => $form->id,
                'name' => $form->name,
                'description' => $form->description,
                'frequency' => $form->frequency,
            ] : null,
            'reviewer' => $this->whenLoaded('reviewer', fn () => $this->reviewer ? ['id' => $this->reviewer->id, 'name' => $this->reviewer->name] : null),
            // Questions with the player's answers (detail views only)
            'questions' => $this->when($form && $form->relationLoaded('questions') && $answers !== null, fn () => $form->questions->map(function ($q) use ($answers, $staff) {
                $a = $answers->get($q->id);
                $media = $a && $a->relationLoaded('media') ? $a->media : null;

                return CheckInFormResource::question($q, false) + [
                    'answer' => $a ? [
                        'value' => $a->value,
                        'photo_url' => $media?->url(),
                        'photo_thumbnail_url' => $media?->url(true),
                    ] : null,
                ];
            })->values()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
