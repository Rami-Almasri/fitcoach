<?php

namespace App\Http\Resources\Admin;

use App\Services\Admin\GymService;
use Illuminate\Http\Request;

/** @mixin \App\Models\Gym */
class GymDetailResource extends GymResource
{
    public function toArray(Request $request): array
    {
        return array_merge(parent::toArray($request), [
            'description' => $this->description,
            'address' => $this->address,
            'website' => $this->website,
            'favicon_url' => $this->fileUrl($this->favicon_path),
            'cover_url' => $this->fileUrl($this->cover_path),
            'social_links' => $this->social_links ?? (object) [],
            'business_hours' => $this->business_hours ?? (object) [],
            'branding' => $this->branding ?? (object) [],
            'resolved_branding' => $this->resolvedBranding(),
            'suspension_reason' => $this->suspension_reason,
            'onboarding' => $this->onboarding ?? (object) [],
            'counts' => app(GymService::class)->counts($this->resource),
            'translations' => [
                'description' => (object) $this->getTranslations('description'),
            ],
        ]);
    }
}
