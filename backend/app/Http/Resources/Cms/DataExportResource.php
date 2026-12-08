<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DataExportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $url = $this->downloadUrl();

        return [
            'id' => $this->uuid,
            'status' => $this->status,
            'format' => $this->format,
            'size' => $this->size,
            'error' => $this->status === 'failed' ? $this->error : null,
            'download_url' => $url,
            'download_url_expires_at' => $url ? min(now()->addHours(\App\Models\DataExport::LINK_TTL_HOURS), $this->expires_at ?? now()->addHours(24))->toIso8601String() : null,
            'completed_at' => $this->completed_at?->toIso8601String(),
            'expires_at' => $this->expires_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
