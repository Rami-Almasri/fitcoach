<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Player extends Model
{
    use Auditable, BelongsToGym, HasFactory, SoftDeletes;

    public const STATUSES = ['active', 'inactive', 'suspended', 'paused', 'lead'];

    protected $fillable = [
        'gym_id', 'user_id', 'coach_id', 'experience_level_id', 'primary_goal_id', 'date_of_birth', 'gender',
        'height_cm', 'weight_kg', 'status', 'start_date', 'notes', 'emergency_contact_name',
        'emergency_contact_phone', 'tags', 'preferences', 'profile_visibility', 'onboarded_at', 'consented_at',
        'last_activity_at',
    ];

    protected $auditExclude = ['last_activity_at'];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'start_date' => 'date',
            'height_cm' => 'float',
            'weight_kg' => 'float',
            'tags' => 'array',
            'preferences' => 'array',
            'onboarded_at' => 'datetime',
            'consented_at' => 'datetime',
            'last_activity_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }

    public function experienceLevel(): BelongsTo
    {
        return $this->belongsTo(ExperienceLevel::class);
    }

    public function primaryGoal(): BelongsTo
    {
        return $this->belongsTo(TrainingGoal::class, 'primary_goal_id');
    }

    public function goals(): HasMany
    {
        return $this->hasMany(PlayerGoal::class);
    }

    /** Is this player accessible by the given user (coach relationship / own record / broad permission)? */
    public function isAccessibleBy(User $user): bool
    {
        if ($user->is_super_admin || $user->can('players.view_all')) {
            return true;
        }
        if ($this->user_id === $user->id) {
            return true;
        }
        $coachId = $user->coach?->id;

        return $coachId !== null && $this->coach_id === $coachId && $user->can('players.view');
    }

    public function scopeAccessibleBy($query, User $user)
    {
        if ($user->is_super_admin || $user->can('players.view_all')) {
            return $query;
        }
        $coachId = $user->coach?->id;

        return $query->where(fn ($q) => $q->where('user_id', $user->id)
            ->when($coachId, fn ($q) => $q->orWhere('coach_id', $coachId)));
    }
}
