<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Translatable\HasTranslations;

class FaqCategory extends Model
{
    use BelongsToGym, HasTranslations;

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'slug', 'name', 'order'];

    protected function casts(): array
    {
        return ['order' => 'integer'];
    }

    public function faqs(): HasMany
    {
        return $this->hasMany(Faq::class, 'category_id');
    }
}
