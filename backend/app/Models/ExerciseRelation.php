<?php

namespace App\Models;

use App\Observers\ExerciseLibraryObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Translatable\HasTranslations;

#[ObservedBy(ExerciseLibraryObserver::class)]
class ExerciseRelation extends Model
{
    use HasTranslations;

    public const REASONS = ['equipment_unavailable', 'difficulty', 'injury', 'beginner', 'variation'];

    public array $translatable = ['notes'];

    protected $fillable = ['exercise_id', 'related_exercise_id', 'type', 'reason', 'notes', 'sort_order'];

    public function exercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class);
    }

    public function relatedExercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class, 'related_exercise_id');
    }
}
