<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class GymClass extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public array $translatable = ['name', 'description'];

    protected $fillable = ['gym_id', 'name', 'description', 'coach_id', 'capacity', 'location', 'duration_minutes', 'color', 'is_active'];

    protected function casts(): array
    {
        return ['capacity' => 'integer', 'duration_minutes' => 'integer', 'is_active' => 'boolean'];
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class)->withTrashed();
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(ClassSession::class, 'class_id');
    }
}
