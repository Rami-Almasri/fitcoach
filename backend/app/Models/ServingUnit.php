<?php

namespace App\Models;

use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Spatie\Translatable\HasTranslations;

class ServingUnit extends Model
{
    use HasTranslations, SharedLibrary;

    /** Technical unit code meaning "N servings of the food item as defined on the item". */
    public const CODE_SERVING = 'serving';

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'code', 'name', 'grams_equivalent', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['grams_equivalent' => 'float', 'is_active' => 'boolean'];
    }
}
