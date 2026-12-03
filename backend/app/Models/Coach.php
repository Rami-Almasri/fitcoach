<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class Coach extends Model
{
    use Auditable, BelongsToGym, HasFactory, HasTranslations, SoftDeletes;

    public const STATUSES = ['active', 'suspended', 'inactive'];

    public array $translatable = ['bio', 'specialization'];

    protected $fillable = [
        'gym_id', 'user_id', 'slug', 'bio', 'specialization', 'certifications', 'years_experience',
        'hire_date', 'status', 'is_public', 'accepts_new_clients', 'max_clients', 'social_links', 'availability',
    ];

    protected function casts(): array
    {
        return [
            'certifications' => 'array',
            'social_links' => 'array',
            'availability' => 'array',
            'hire_date' => 'date',
            'is_public' => 'boolean',
            'accepts_new_clients' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function players(): HasMany
    {
        return $this->hasMany(Player::class);
    }
}
