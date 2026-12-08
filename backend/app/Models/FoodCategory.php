<?php

namespace App\Models;

use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Translatable\HasTranslations;

class FoodCategory extends Model
{
    use HasTranslations, SharedLibrary;

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'slug', 'name', 'icon', 'color', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function foods(): HasMany
    {
        return $this->hasMany(FoodItem::class, 'category_id');
    }
}
