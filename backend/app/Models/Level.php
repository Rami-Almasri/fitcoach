<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Spatie\Translatable\HasTranslations;

/** Gamification level (XP threshold). A gym with its own levels uses only those; otherwise platform levels. */
class Level extends Model
{
    use Auditable, HasTranslations, SharedLibrary;

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'number', 'name', 'min_xp', 'icon', 'color'];

    protected function casts(): array
    {
        return ['number' => 'integer', 'min_xp' => 'integer'];
    }
}
