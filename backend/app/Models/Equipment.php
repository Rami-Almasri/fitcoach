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
class Equipment extends Model
{
    use HasFactory, HasTranslations, SharedLibrary, SoftDeletes;

    protected $table = 'equipment';

    public array $translatable = ['name', 'description'];

    protected $fillable = ['gym_id', 'slug', 'name', 'description', 'image_path', 'weight_applicable', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['weight_applicable' => 'boolean', 'is_active' => 'boolean'];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path ? \Illuminate\Support\Facades\Storage::disk('public')->url($this->image_path) : null;
    }

    public function exercises(): BelongsToMany
    {
        return $this->belongsToMany(Exercise::class, 'equipment_exercise');
    }
}
