<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class Habit extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const FREQUENCIES = ['daily', 'weekly', 'specific_days'];

    public const METRIC_KEYS = ['water', 'steps', 'sleep'];

    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'gym_id', 'created_by', 'name', 'description', 'icon', 'color', 'frequency', 'days',
        'target_value', 'unit', 'metric_key', 'is_active',
    ];

    protected function casts(): array
    {
        return ['days' => 'array', 'target_value' => 'float', 'is_active' => 'boolean'];
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(HabitAssignment::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }
}
