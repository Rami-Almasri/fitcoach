<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Spatie\Translatable\HasTranslations;

/** Nutrient values are per serving (serving_size x servingUnit). */
class FoodItem extends Model
{
    use Auditable, HasTranslations, SharedLibrary, SoftDeletes;

    public const MACROS = ['calories', 'protein_g', 'carbs_g', 'fat_g'];

    public array $translatable = ['name'];

    protected $fillable = [
        'gym_id', 'name', 'brand', 'category_id', 'serving_size', 'serving_unit_id', 'calories', 'protein_g',
        'carbs_g', 'fat_g', 'fiber_g', 'sugar_g', 'sodium_mg', 'barcode', 'is_active', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'serving_size' => 'float',
            'calories' => 'float',
            'protein_g' => 'float',
            'carbs_g' => 'float',
            'fat_g' => 'float',
            'fiber_g' => 'float',
            'sugar_g' => 'float',
            'sodium_mg' => 'float',
            'is_active' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(FoodCategory::class, 'category_id');
    }

    public function servingUnit(): BelongsTo
    {
        return $this->belongsTo(ServingUnit::class);
    }

    /** Search by translated name (en, ar and the request locale), brand or exact barcode. */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);
        if ($term === '') {
            return $query;
        }
        $like = '%'.mb_strtolower(addcslashes(Str::limit($term, 100, ''), '%_\\')).'%';
        $locales = array_unique(['en', 'ar', app()->getLocale()]);

        return $query->where(function (Builder $q) use ($like, $locales, $term) {
            foreach ($locales as $locale) {
                if (! preg_match('/^[a-z]{2}$/', $locale)) {
                    continue;
                }
                $q->orWhereRaw('LOWER(JSON_UNQUOTE(JSON_EXTRACT(food_items.name, ?))) LIKE ?', ['$."'.$locale.'"', $like]);
            }
            $q->orWhereRaw('LOWER(food_items.brand) LIKE ?', [$like])
                ->orWhere('food_items.barcode', $term);
        });
    }
}
