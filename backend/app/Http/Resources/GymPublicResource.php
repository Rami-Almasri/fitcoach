<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Public-safe gym info + branding (used by bootstrap and the auth payload). */
class GymPublicResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'logo_url' => $this->fileUrl($this->logo_path),
            'favicon_url' => $this->fileUrl($this->favicon_path),
            'cover_url' => $this->fileUrl($this->cover_path),
            'email' => $this->email,
            'phone' => $this->phone,
            'address' => $this->address,
            'city' => $this->city,
            'country' => $this->country,
            'website' => $this->website,
            'timezone' => $this->timezone,
            'currency' => $this->currency,
            'locale' => $this->locale,
            'social_links' => $this->social_links ?? (object) [],
            'business_hours' => $this->business_hours ?? (object) [],
            'branding' => $this->resolvedBranding(),
            'status' => $this->status,
        ];
    }
}
