<?php

namespace App\Models;

use App\Observers\ExerciseLibraryObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Spatie\Translatable\HasTranslations;

#[ObservedBy(ExerciseLibraryObserver::class)]
class BodyRegion extends Model
{
    use HasFactory, HasTranslations, SharedLibrary;

    public const VIEWS = ['front', 'back', 'left', 'right'];

    public const SIDES = ['left', 'right', 'center'];

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'slug', 'name', 'view', 'side', 'svg_id', 'model_identifier', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function muscles(): BelongsToMany
    {
        return $this->belongsToMany(MuscleGroup::class, 'body_region_muscle');
    }
}
