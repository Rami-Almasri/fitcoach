<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Translatable\HasTranslations;

class Feature extends Model
{
    use HasTranslations;

    public array $translatable = ['name', 'description'];

    protected $fillable = ['key', 'name', 'description', 'group', 'default_enabled', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['default_enabled' => 'boolean', 'is_active' => 'boolean'];
    }
}
