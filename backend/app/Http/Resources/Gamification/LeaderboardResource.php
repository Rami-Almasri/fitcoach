<?php

namespace App\Http\Resources\Gamification;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Leaderboard */
class LeaderboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'metric' => $this->metric,
            'period' => $this->period,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
            'translations' => ['name' => $this->getTranslations('name')],
        ];
    }
}
