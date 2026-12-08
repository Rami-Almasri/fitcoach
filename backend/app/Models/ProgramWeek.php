<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProgramWeek extends Model
{
    protected $fillable = ['program_id', 'phase_id', 'week_number', 'notes', 'deload'];

    protected function casts(): array
    {
        return ['week_number' => 'integer', 'deload' => 'boolean'];
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(Program::class);
    }

    public function phase(): BelongsTo
    {
        return $this->belongsTo(ProgramPhase::class, 'phase_id');
    }

    public function days(): HasMany
    {
        return $this->hasMany(ProgramDay::class, 'week_id')->orderBy('day_number');
    }
}
