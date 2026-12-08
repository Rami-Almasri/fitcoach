<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PurchaseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'listing' => $this->relationLoaded('listing') && $this->listing ? [
                'id' => $this->listing->id,
                'slug' => $this->listing->slug,
                'title' => $this->listing->title,
                'program_id' => $this->listing->program_id,
            ] : ['id' => $this->listing_id],
            'buyer' => $this->relationLoaded('user') && $this->user ? ['id' => $this->user->id, 'name' => $this->user->name] : null,
            'price' => (string) $this->price,
            'currency' => $this->currency,
            'status' => $this->status,
            'payment_id' => $this->payment_id,
            'purchased_at' => $this->purchased_at?->toIso8601String(),
            'access_granted_at' => $this->access_granted_at?->toIso8601String(),
            'has_access' => $this->access_granted_at !== null && $this->status === 'paid',
            'program_assignment_id' => $this->program_assignment_id,
            'review' => $this->relationLoaded('review') && $this->review ? ['id' => $this->review->id, 'rating' => $this->review->rating, 'status' => $this->review->status] : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
