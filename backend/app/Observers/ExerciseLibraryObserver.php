<?php

namespace App\Observers;

use App\Models\Exercise;
use App\Models\ExerciseMedia;
use App\Models\ExerciseRelation;
use App\Services\Exercises\ExerciseLibraryCache;
use Illuminate\Database\Eloquent\Model;

/**
 * Invalidates exercise-library caches whenever any library row changes.
 * Pivot syncs (muscles/equipment/categories/region muscles) don't fire model events; the services that perform them
 * call ExerciseLibraryCache::bump() explicitly.
 */
class ExerciseLibraryObserver
{
    public function __construct(private ExerciseLibraryCache $cache)
    {
    }

    public function saved(Model $model): void
    {
        $this->invalidate($model);
    }

    public function deleted(Model $model): void
    {
        $this->invalidate($model);
    }

    public function restored(Model $model): void
    {
        $this->invalidate($model);
    }

    public function forceDeleted(Model $model): void
    {
        $this->invalidate($model);
    }

    private function invalidate(Model $model): void
    {
        if ($model instanceof ExerciseMedia || $model instanceof ExerciseRelation) {
            $gymId = Exercise::withoutGymScope()->withTrashed()->whereKey($model->exercise_id)->value('gym_id');
            $this->cache->bump($gymId !== null ? (int) $gymId : null);

            return;
        }

        $this->cache->bump($model->gym_id !== null ? (int) $model->gym_id : null);
    }
}
