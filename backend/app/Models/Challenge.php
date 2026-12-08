<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;
use Spatie\Translatable\HasTranslations;

class Challenge extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const STATUSES = ['draft', 'active', 'completed', 'cancelled'];

    public const VISIBILITIES = ['public', 'invite'];

    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'gym_id', 'created_by', 'coach_id', 'name', 'description', 'cover_image_path', 'metric', 'target_value',
        'starts_at', 'ends_at', 'points_reward', 'visibility', 'max_participants', 'status', 'finalized_at',
    ];

    protected function casts(): array
    {
        return [
            'target_value' => 'decimal:2',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'finalized_at' => 'datetime',
            'points_reward' => 'integer',
            'max_participants' => 'integer',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class)->withTrashed();
    }

    public function participants(): HasMany
    {
        return $this->hasMany(ChallengeParticipant::class);
    }

    public function isOpen(): bool
    {
        return $this->status === 'active' && $this->ends_at->isFuture();
    }

    public function coverUrl(): ?string
    {
        return $this->cover_image_path ? Storage::disk('public')->url($this->cover_image_path) : null;
    }
}
