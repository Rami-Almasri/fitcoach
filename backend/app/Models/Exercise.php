<?php

namespace App\Models;

use App\Observers\ExerciseLibraryObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use App\Models\Concerns\Auditable;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;
use Spatie\Translatable\HasTranslations;

#[ObservedBy(ExerciseLibraryObserver::class)]
class Exercise extends Model
{
    use Auditable, HasFactory, HasTranslations, SharedLibrary, SoftDeletes;

    /** Tracking models (technical): decide which prescription/log fields apply. */
    public const TRACKING_TYPES = ['weight_reps', 'reps', 'time', 'distance', 'distance_time', 'weight_time'];

    public const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

    public const STATUSES = ['draft', 'published', 'archived'];

    public const RELATION_TYPES = ['alternative', 'progression', 'regression'];

    public const MECHANICS = ['compound', 'isolation'];

    public const LATERALITIES = ['bilateral', 'unilateral'];

    public const FORCES = ['push', 'pull', 'static'];

    public const MUSCLE_ROLES = ['primary', 'secondary', 'stabilizer'];

    public array $translatable = [
        'name', 'description', 'instructions', 'setup_instructions', 'execution_instructions',
        'breathing_instructions', 'common_mistakes', 'safety_notes', 'seo_title', 'seo_description',
    ];

    protected $fillable = [
        'gym_id', 'created_by', 'movement_pattern_id', 'slug', 'name', 'description', 'instructions',
        'setup_instructions', 'execution_instructions', 'breathing_instructions', 'common_mistakes', 'safety_notes',
        'difficulty', 'tracking_type', 'mechanic', 'laterality', 'force', 'allow_substitution', 'video_url',
        'thumbnail_path', 'seo_title', 'seo_description', 'status',
    ];

    protected function casts(): array
    {
        return ['allow_substitution' => 'boolean', 'usage_count' => 'integer'];
    }

    public function movementPattern(): BelongsTo
    {
        return $this->belongsTo(MovementPattern::class);
    }

    public function muscles(): BelongsToMany
    {
        return $this->belongsToMany(MuscleGroup::class, 'exercise_muscle')->withPivot('role', 'activation');
    }

    public function primaryMuscles(): BelongsToMany
    {
        return $this->muscles()->wherePivot('role', 'primary');
    }

    public function secondaryMuscles(): BelongsToMany
    {
        return $this->muscles()->wherePivot('role', 'secondary');
    }

    public function equipment(): BelongsToMany
    {
        return $this->belongsToMany(Equipment::class, 'equipment_exercise')->withPivot('is_optional');
    }

    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(ExerciseCategory::class, 'exercise_exercise_category');
    }

    public function media(): HasMany
    {
        return $this->hasMany(ExerciseMedia::class)->orderBy('sort_order');
    }

    public function relations(): HasMany
    {
        return $this->hasMany(ExerciseRelation::class)->orderBy('sort_order');
    }

    public function related(string $type): BelongsToMany
    {
        return $this->belongsToMany(Exercise::class, 'exercise_relations', 'exercise_id', 'related_exercise_id')
            ->wherePivot('type', $type)
            ->withPivot('type', 'reason', 'notes', 'sort_order')
            ->orderByPivot('sort_order');
    }

    public function alternatives(): BelongsToMany
    {
        return $this->related('alternative');
    }

    public function progressions(): BelongsToMany
    {
        return $this->related('progression');
    }

    public function regressions(): BelongsToMany
    {
        return $this->related('regression');
    }

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    /** Whether weight × reps volume is meaningful for this exercise. */
    public function tracksWeight(): bool
    {
        return in_array($this->tracking_type, ['weight_reps', 'weight_time'], true);
    }

    public function getThumbnailUrlAttribute(): ?string
    {
        return $this->thumbnail_path ? Storage::disk('public')->url($this->thumbnail_path) : null;
    }
}
