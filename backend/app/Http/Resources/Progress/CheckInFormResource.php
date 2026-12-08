<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CheckInFormResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $staff = $request->is('api/v1/coach/*') || $request->is('api/v1/admin/*');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'frequency' => $this->frequency,
            'custom_days' => $this->custom_days,
            'due_weekday' => $this->due_weekday,
            'is_active' => $this->is_active,
            'questions_count' => $this->when(isset($this->questions_count), fn () => $this->questions_count),
            'assignments_count' => $this->when(isset($this->assignments_count), fn () => $this->assignments_count),
            'questions' => $this->whenLoaded('questions', fn () => $this->questions->map(fn ($q) => self::question($q, $staff))->values()),
            'translations' => $this->when($staff, fn () => [
                'name' => $this->getTranslations('name'),
                'description' => $this->getTranslations('description'),
            ]),
            'created_by' => $this->created_by,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }

    public static function question($q, bool $withTranslations = false): array
    {
        $locale = app()->getLocale();

        return array_filter([
            'id' => $q->id,
            'type' => $q->type,
            'label' => $q->label,
            'help_text' => $q->help_text ?: null,
            'options' => $q->options ? collect($q->options)->map(fn ($o) => [
                'value' => $o['value'] ?? null,
                'label' => is_array($o['label'] ?? null) ? ($o['label'][$locale] ?? $o['label']['en'] ?? reset($o['label'])) : ($o['label'] ?? null),
                'translations' => $withTranslations && is_array($o['label'] ?? null) ? $o['label'] : null,
            ])->map(fn ($o) => array_filter($o, fn ($v) => $v !== null))->values()->all() : null,
            'min' => $q->min,
            'max' => $q->max,
            'is_required' => $q->is_required,
            'order' => $q->order,
            'metric_key' => $q->metric_key,
            'translations' => $withTranslations ? ['label' => $q->getTranslations('label'), 'help_text' => $q->getTranslations('help_text')] : null,
        ], fn ($v, $k) => $v !== null || in_array($k, ['min', 'max', 'help_text', 'options', 'metric_key'], true), ARRAY_FILTER_USE_BOTH);
    }
}
