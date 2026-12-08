<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

/**
 * A workout prescription. Kinds (by ownership columns):
 *  - library workout / template: program_id NULL, player_id NULL (is_template marks reusable templates)
 *  - program-owned copy: program_id set (referenced by program_day_workouts)
 *  - per-player snapshot: player_id set (referenced by scheduled_workouts)
 */
class Workout extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const STATUSES = ['draft', 'active', 'archived'];

    public const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'gym_id', 'created_by', 'name', 'description', 'goal_id', 'difficulty', 'estimated_duration_minutes',
        'notes', 'is_template', 'template_category', 'status', 'source_workout_id', 'program_id', 'player_id',
    ];

    protected function casts(): array
    {
        return ['is_template' => 'boolean', 'estimated_duration_minutes' => 'integer'];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }

    public function goal(): BelongsTo
    {
        return $this->belongsTo(TrainingGoal::class, 'goal_id');
    }

    public function groups(): HasMany
    {
        return $this->hasMany(WorkoutExerciseGroup::class)->orderBy('order');
    }

    public function exercises(): HasMany
    {
        return $this->hasMany(WorkoutExercise::class)->orderBy('order');
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(Workout::class, 'source_workout_id')->withTrashed();
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(Program::class);
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    /** Library workouts (templates + coach workouts), excluding program/player copies. */
    public function scopeLibrary(Builder $query): Builder
    {
        return $query->whereNull('program_id')->whereNull('player_id');
    }

    /** Eager-load spec for the full nested prescription. */
    public static function nestedRelations(): array
    {
        return [
            'groups',
            'exercises.sets',
            'exercises.exercise' => fn ($q) => $q->withTrashed(),
            'exercises.exercise.primaryMuscles',
        ];
    }
}
