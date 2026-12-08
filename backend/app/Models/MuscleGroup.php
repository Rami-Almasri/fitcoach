<?php

namespace App\Models;

use App\Observers\ExerciseLibraryObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

#[ObservedBy(ExerciseLibraryObserver::class)]
class MuscleGroup extends Model
{
    use HasFactory, HasTranslations, SharedLibrary, SoftDeletes;

    public const REGIONS = ['upper_body', 'lower_body', 'core', 'full_body'];

    public const BODY_SIDES = ['front', 'back', 'both'];

    public array $translatable = ['name', 'description'];

    protected $fillable = ['gym_id', 'parent_id', 'slug', 'name', 'description', 'region', 'body_side', 'anatomy_image_path', 'model_identifier', 'color', 'recovery_hours', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(MuscleGroup::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(MuscleGroup::class, 'parent_id');
    }

    public function bodyRegions(): BelongsToMany
    {
        return $this->belongsToMany(BodyRegion::class, 'body_region_muscle');
    }

    public function getAnatomyImageUrlAttribute(): ?string
    {
        return $this->anatomy_image_path ? \Illuminate\Support\Facades\Storage::disk('public')->url($this->anatomy_image_path) : null;
    }

    public function exercises(): BelongsToMany
    {
        return $this->belongsToMany(Exercise::class, 'exercise_muscle')->withPivot('role', 'activation');
    }
}
