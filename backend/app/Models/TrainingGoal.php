<?php

namespace App\Models;

use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class TrainingGoal extends Model
{
    use HasFactory, HasTranslations, SharedLibrary, SoftDeletes;

    public array $translatable = ['name', 'description'];

    protected $fillable = ['gym_id', 'slug', 'name', 'description', 'icon', 'color', 'metadata', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['metadata' => 'array', 'is_active' => 'boolean'];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
