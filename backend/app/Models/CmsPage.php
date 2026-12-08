<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class CmsPage extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const TYPES = ['page', 'home', 'legal', 'landing'];

    public const STATUSES = ['draft', 'published', 'archived'];

    public const NAV_LOCATIONS = ['header', 'footer', 'both'];

    public array $translatable = ['title'];

    protected $fillable = [
        'gym_id', 'slug', 'title', 'type', 'template', 'status', 'published_at', 'seo',
        'show_in_nav', 'nav_location', 'nav_order', 'created_by', 'updated_by',
    ];

    protected $hidden = ['preview_token'];

    protected $auditExclude = ['preview_token', 'preview_expires_at'];

    protected function casts(): array
    {
        return [
            'seo' => 'array',
            'show_in_nav' => 'boolean',
            'nav_order' => 'integer',
            'published_at' => 'datetime',
            'preview_expires_at' => 'datetime',
        ];
    }

    public function sections(): HasMany
    {
        return $this->hasMany(CmsSection::class, 'page_id')->orderBy('order')->orderBy('id');
    }

    /** Published and live (published_at not in the future). */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published')
            ->where(fn ($q) => $q->whereNull('published_at')->orWhere('published_at', '<=', now()));
    }

    public function isLive(): bool
    {
        return $this->status === 'published' && (! $this->published_at || $this->published_at->lte(now()));
    }
}
