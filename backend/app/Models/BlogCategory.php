<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Translatable\HasTranslations;

class BlogCategory extends Model
{
    use BelongsToGym, HasTranslations;

    public array $translatable = ['name', 'description'];

    protected $fillable = ['gym_id', 'slug', 'name', 'description', 'order'];

    protected function casts(): array
    {
        return ['order' => 'integer'];
    }

    public function posts(): HasMany
    {
        return $this->hasMany(BlogPost::class, 'category_id');
    }
}
