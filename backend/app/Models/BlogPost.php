<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class BlogPost extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const STATUSES = ['draft', 'scheduled', 'published', 'archived'];

    /** Average adult reading speed used for reading_minutes. */
    public const WORDS_PER_MINUTE = 200;

    public array $translatable = ['title', 'excerpt', 'content'];

    protected $fillable = [
        'gym_id', 'author_id', 'category_id', 'slug', 'title', 'excerpt', 'content', 'seo',
        'cover_media_id', 'status', 'published_at',
    ];

    protected $auditExclude = ['views_count'];

    protected function casts(): array
    {
        return [
            'seo' => 'array',
            'published_at' => 'datetime',
            'reading_minutes' => 'integer',
            'views_count' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (BlogPost $post) {
            $words = 0;
            foreach ($post->getTranslations('content') as $text) {
                $words = max($words, count(preg_split('/\s+/u', trim(strip_tags((string) $text)), -1, PREG_SPLIT_NO_EMPTY)));
            }
            $post->reading_minutes = max(1, (int) ceil($words / self::WORDS_PER_MINUTE));
        });
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id')->withTrashed();
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(BlogCategory::class, 'category_id');
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(BlogTag::class, 'blog_post_tag');
    }

    public function cover(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'cover_media_id');
    }

    /** Visible publicly: published, or scheduled whose time has come (query-time auto-publish). */
    public function scopeLive(Builder $query): Builder
    {
        return $query->whereIn('status', ['published', 'scheduled'])
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now());
    }

    /** Effective status: a scheduled post past its publish time is reported as published. */
    public function effectiveStatus(): string
    {
        if ($this->status === 'scheduled' && $this->published_at && $this->published_at->lte(now())) {
            return 'published';
        }

        return $this->status;
    }
}
