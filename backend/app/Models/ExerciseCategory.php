<?php

namespace App\Models;

use App\Observers\ExerciseLibraryObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

#[ObservedBy(ExerciseLibraryObserver::class)]
class ExerciseCategory extends Model
{
    use HasFactory, HasTranslations, SharedLibrary, SoftDeletes;

    public array $translatable = ['name', 'description'];

    protected $fillable = ['gym_id', 'slug', 'name', 'description', 'icon', 'color', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function exercises(): BelongsToMany
    {
        return $this->belongsToMany(Exercise::class, 'exercise_exercise_category');
    }
}
