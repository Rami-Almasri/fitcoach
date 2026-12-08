<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use App\Support\Cms\Localized;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class MarketplaceListing extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const STATUSES = ['draft', 'pending_review', 'published', 'rejected', 'archived'];

    public const DIFFICULTIES = ['beginner', 'intermediate', 'advanced', 'all_levels'];

    public array $translatable = ['title', 'description', 'target_audience'];

    protected $fillable = [
        'gym_id', 'coach_id', 'program_id', 'slug', 'title', 'description', 'target_audience', 'cover_media_id',
        'price', 'currency', 'duration_weeks', 'difficulty', 'included_features', 'status', 'rejection_reason',
        'moderated_by', 'moderated_at', 'published_at',
    ];

    protected $auditExclude = ['sales_count', 'rating_avg', 'rating_count'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'rating_avg' => 'float',
            'included_features' => 'array',
            'published_at' => 'datetime',
            'moderated_at' => 'datetime',
            'duration_weeks' => 'integer',
            'sales_count' => 'integer',
            'rating_count' => 'integer',
        ];
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function cover(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'cover_media_id');
    }

    public function purchases(): HasMany
    {
        return $this->hasMany(ProgramPurchase::class, 'listing_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(ProgramReview::class, 'listing_id');
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }

    /** Localized list of included features. */
    public function localizedFeatures(): array
    {
        $value = Localized::pick($this->included_features ?? []);

        return is_array($value) ? array_values($value) : [];
    }

    public function recalculateRating(): void
    {
        $stats = ProgramReview::withoutGymScope()->where('listing_id', $this->id)->where('status', 'approved')
            ->selectRaw('COUNT(*) as c, AVG(rating) as a')->first();
        $this->forceFill([
            'rating_count' => (int) ($stats->c ?? 0),
            'rating_avg' => round((float) ($stats->a ?? 0), 2),
        ])->saveQuietly();
    }
}
