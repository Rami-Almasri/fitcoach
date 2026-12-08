<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Translatable\HasTranslations;

/** Child of CheckInForm (tenant enforced through the form). */
class CheckInQuestion extends Model
{
    use HasTranslations;

    public const TYPES = ['text', 'textarea', 'number', 'rating', 'yes_no', 'select', 'multiselect', 'scale', 'photo', 'date'];

    public const METRIC_KEYS = ['sleep', 'sleep_hours', 'energy', 'stress', 'soreness', 'fatigue', 'mood', 'weight', 'training_quality', 'nutrition_adherence'];

    public array $translatable = ['label', 'help_text'];

    protected $fillable = ['form_id', 'type', 'label', 'help_text', 'options', 'min', 'max', 'is_required', 'order', 'metric_key'];

    protected function casts(): array
    {
        return ['options' => 'array', 'min' => 'float', 'max' => 'float', 'is_required' => 'boolean', 'order' => 'integer'];
    }

    public function form(): BelongsTo
    {
        return $this->belongsTo(CheckInForm::class, 'form_id')->withTrashed();
    }

    /** Allowed option values for select/multiselect. */
    public function optionValues(): array
    {
        return collect($this->options ?? [])->map(fn ($o) => is_array($o) ? (string) ($o['value'] ?? '') : (string) $o)
            ->filter(fn ($v) => $v !== '')->values()->all();
    }
}
