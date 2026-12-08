<?php

namespace App\Models;

use App\Observers\ExerciseLibraryObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Translatable\HasTranslations;

#[ObservedBy(ExerciseLibraryObserver::class)]
class ExerciseMedia extends Model
{
    use HasTranslations;

    protected $table = 'exercise_media';

    public const TYPES = ['video', 'image', 'animation'];

    public const STATUSES = ['active', 'inactive'];

    public array $translatable = ['caption'];

    protected $fillable = [
        'exercise_id', 'media_id', 'type', 'external_url', 'provider', 'caption', 'language',
        'duration_seconds', 'is_primary', 'status', 'sort_order',
    ];

    protected function casts(): array
    {
        return ['is_primary' => 'boolean', 'duration_seconds' => 'integer', 'sort_order' => 'integer'];
    }

    public function exercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    public function url(): ?string
    {
        return $this->external_url ?: $this->media?->url();
    }
}
