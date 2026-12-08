<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FaqResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'category' => $this->relationLoaded('category') && $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'question' => $this->question,
            'answer' => $this->answer,
            'order' => $this->order,
            'status' => $this->status,
            'translations' => [
                'question' => $this->getTranslations('question'),
                'answer' => $this->getTranslations('answer'),
            ],
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
