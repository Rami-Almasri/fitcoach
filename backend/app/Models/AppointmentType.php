<?php

namespace App\Models;

use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

/** Shared library: kinds of appointments (PT Session, Assessment, ...). */
class AppointmentType extends Model
{
    use HasTranslations, SharedLibrary, SoftDeletes;

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'slug', 'name', 'duration_minutes', 'color', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'duration_minutes' => 'integer', 'sort_order' => 'integer'];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
