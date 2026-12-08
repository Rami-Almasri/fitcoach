<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class Program extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const STATUSES = ['draft', 'published', 'archived'];

    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'gym_id', 'created_by', 'name', 'description', 'goal_id', 'difficulty', 'duration_weeks', 'is_template',
        'status', 'cover_media_id', 'progression_rules', 'notes', 'source_program_id',
    ];

    protected function casts(): array
    {
        return ['is_template' => 'boolean', 'progression_rules' => 'array', 'duration_weeks' => 'integer'];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }

    public function goal(): BelongsTo
    {
        return $this->belongsTo(TrainingGoal::class, 'goal_id');
    }

    public function cover(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'cover_media_id');
    }

    public function phases(): HasMany
    {
        return $this->hasMany(ProgramPhase::class)->orderBy('order');
    }

    public function weeks(): HasMany
    {
        return $this->hasMany(ProgramWeek::class)->orderBy('week_number');
    }

    public function ownedWorkouts(): HasMany
    {
        return $this->hasMany(Workout::class);
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(ProgramAssignment::class);
    }

    public static function nestedRelations(): array
    {
        return [
            'goal', 'cover',
            'phases.weeks.days.dayWorkouts.workout' => fn ($q) => $q->withTrashed()->withCount('exercises'),
        ];
    }
}
