<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Translatable\HasTranslations;

class ProgramDay extends Model
{
    use HasTranslations;

    public array $translatable = ['name'];

    protected $fillable = ['week_id', 'day_number', 'name', 'is_rest_day'];

    protected function casts(): array
    {
        return ['day_number' => 'integer', 'is_rest_day' => 'boolean'];
    }

    public function week(): BelongsTo
    {
        return $this->belongsTo(ProgramWeek::class, 'week_id');
    }

    public function dayWorkouts(): HasMany
    {
        return $this->hasMany(ProgramDayWorkout::class, 'day_id')->orderBy('order');
    }
}
