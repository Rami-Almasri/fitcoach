<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AiDraftResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'status' => $this->status,
            'player_id' => $this->player_id,
            'input' => $this->input ?? (object) [],
            'output' => $this->output,
            'provider' => $this->provider,
            'model' => $this->model,
            'tokens' => $this->tokens,
            'error' => $this->error,
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'applied' => false, // drafts are never applied automatically
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
