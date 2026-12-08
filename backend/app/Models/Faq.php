<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Translatable\HasTranslations;

class Faq extends Model
{
    use Auditable, BelongsToGym, HasTranslations;

    public const STATUSES = ['draft', 'published'];

    public array $translatable = ['question', 'answer'];

    protected $fillable = ['gym_id', 'category_id', 'question', 'answer', 'order', 'status'];

    protected function casts(): array
    {
        return ['order' => 'integer'];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(FaqCategory::class, 'category_id');
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }
}
