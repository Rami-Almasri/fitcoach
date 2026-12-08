<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Translatable\HasTranslations;

class ProgramPhase extends Model
{
    use HasTranslations;

    public array $translatable = ['name'];

    protected $fillable = ['program_id', 'name', 'order', 'notes'];

    protected function casts(): array
    {
        return ['order' => 'integer'];
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(Program::class);
    }

    public function weeks(): HasMany
    {
        return $this->hasMany(ProgramWeek::class, 'phase_id')->orderBy('week_number');
    }
}
