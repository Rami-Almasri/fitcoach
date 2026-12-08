<?php

namespace App\Http\Resources\Admin;

use App\Services\Admin\CustomFieldService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\CustomField */
class CustomFieldResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $options = CustomFieldService::normalizeOptions($this->options);
        $locale = app()->getLocale();

        return [
            'id' => $this->id,
            'entity_type' => $this->entity_type,
            'key' => $this->key,
            'label' => $this->label,
            'type' => $this->type,
            'options' => collect($options)->map(fn ($o) => [
                'value' => $o['value'],
                'label' => $o['label'][$locale] ?? $o['label'][config('app.fallback_locale', 'en')] ?? (reset($o['label']) ?: $o['value']),
                'translations' => (object) $o['label'],
            ])->all(),
            'help_text' => $this->help_text,
            'is_required' => (bool) $this->is_required,
            'is_active' => (bool) $this->is_active,
            'visible_to_player' => (bool) $this->visible_to_player,
            'sort_order' => (int) $this->sort_order,
            'is_global' => $this->gym_id === null,
            'is_editable' => $user ? $this->isEditableBy($user) : false,
            'translations' => [
                'label' => (object) $this->getTranslations('label'),
                'help_text' => (object) $this->getTranslations('help_text'),
            ],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
