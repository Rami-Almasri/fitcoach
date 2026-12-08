<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewResource extends JsonResource
{
    /** Public variant: reviewer shown by first name + initial only. */
    public static function publicArray($review): array
    {
        $name = $review->user?->first_name ?: $review->user?->name;
        $initial = $review->user?->last_name ? mb_substr($review->user->last_name, 0, 1).'.' : '';

        return [
            'id' => $review->id,
            'rating' => $review->rating,
            'title' => $review->title,
            'body' => $review->body,
            'reviewer' => trim(($name ?? '').' '.$initial) ?: null,
            'verified_purchase' => $review->verified_purchase,
            'created_at' => $review->created_at?->toIso8601String(),
        ];
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'listing' => $this->relationLoaded('listing') && $this->listing ? ['id' => $this->listing->id, 'title' => $this->listing->title] : ['id' => $this->listing_id],
            'user' => $this->relationLoaded('user') && $this->user ? ['id' => $this->user->id, 'name' => $this->user->name] : null,
            'purchase_id' => $this->purchase_id,
            'rating' => $this->rating,
            'title' => $this->title,
            'body' => $this->body,
            'status' => $this->status,
            'verified_purchase' => $this->verified_purchase,
            'moderated_at' => $this->moderated_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
