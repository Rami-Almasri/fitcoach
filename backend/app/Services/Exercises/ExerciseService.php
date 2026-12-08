<?php

namespace App\Services\Exercises;

use App\Models\Exercise;
use App\Models\ExerciseMedia;
use App\Models\ExerciseRelation;
use App\Models\User;
use App\Rules\VideoUrl;
use App\Services\Media\MediaService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Exercise writes: create/update with pivots, duplicate (platform → gym copy), archive, media management. */
class ExerciseService
{
    public const TRANSLATABLE_INPUT = [
        'name', 'description', 'instructions', 'setup_instructions', 'execution_instructions',
        'breathing_instructions', 'common_mistakes', 'safety_notes', 'seo_title', 'seo_description',
    ];

    private const SCALARS = [
        'movement_pattern_id', 'difficulty', 'tracking_type', 'mechanic', 'laterality', 'force',
        'allow_substitution', 'status', 'video_url',
    ];

    public function __construct(
        private LibrarySupport $support,
        private ExerciseLibraryCache $cache,
        private MediaService $media,
    ) {
    }

    /** Eager loads needed by ExerciseDetailResource. */
    public static function detailRelations(bool $publishedOnly = false): array
    {
        $related = fn ($q) => $publishedOnly ? $q->where('exercises.status', 'published') : $q;

        return [
            'movementPattern', 'muscles', 'equipment', 'categories',
            'media' => fn ($q) => $publishedOnly ? $q->where('status', 'active')->with('media') : $q->with('media'),
            'alternatives' => $related, 'progressions' => $related, 'regressions' => $related,
        ];
    }

    public static function listRelations(): array
    {
        return ['movementPattern', 'muscles', 'equipment', 'categories'];
    }

    public function create(array $data, User $user, ?UploadedFile $thumbnail = null): Exercise
    {
        return DB::transaction(function () use ($data, $user, $thumbnail) {
            $gymId = $this->support->targetGymId();
            $exercise = new Exercise;
            $exercise->gym_id = $gymId;
            $exercise->created_by = $user->id;
            $exercise->slug = $this->support->uniqueSlug(Exercise::class, $this->support->slugSource($data['name'] ?? ''), $gymId, null, $data['slug'] ?? null);
            $exercise->status = $data['status'] ?? 'draft';
            $this->fill($exercise, $data);
            if ($thumbnail) {
                $exercise->thumbnail_path = $this->support->storeImage($thumbnail, $gymId, 'exercises');
            }
            $exercise->save();
            $this->syncPivots($exercise, $data);

            return $exercise;
        });
    }

    public function update(Exercise $exercise, array $data, ?UploadedFile $thumbnail = null): Exercise
    {
        return DB::transaction(function () use ($exercise, $data, $thumbnail) {
            if (! empty($data['slug']) && $data['slug'] !== $exercise->slug) {
                $exercise->slug = $this->support->uniqueSlug(Exercise::class, '', $exercise->gym_id, $exercise->id, $data['slug']);
            }
            $this->fill($exercise, $data);
            if ($thumbnail) {
                $this->support->deleteImage($exercise->thumbnail_path);
                $exercise->thumbnail_path = $this->support->storeImage($thumbnail, $exercise->gym_id, 'exercises');
            } elseif (! empty($data['remove_thumbnail'])) {
                $this->support->deleteImage($exercise->thumbnail_path);
                $exercise->thumbnail_path = null;
            }
            $exercise->save();
            $this->syncPivots($exercise, $data);

            return $exercise;
        });
    }

    public function syncPivots(Exercise $exercise, array $data): void
    {
        $changed = false;
        if (array_key_exists('muscles', $data)) {
            $exercise->muscles()->sync(collect($data['muscles'] ?? [])->mapWithKeys(fn ($m) => [
                (int) $m['id'] => ['role' => $m['role'], 'activation' => $m['activation'] ?? null],
            ])->all());
            $changed = true;
        }
        if (array_key_exists('equipment', $data)) {
            $exercise->equipment()->sync(collect($data['equipment'] ?? [])->mapWithKeys(fn ($e) => [
                (int) $e['id'] => ['is_optional' => (bool) ($e['is_optional'] ?? false)],
            ])->all());
            $changed = true;
        }
        if (array_key_exists('category_ids', $data)) {
            $exercise->categories()->sync(array_map('intval', $data['category_ids'] ?? []));
            $changed = true;
        }
        if (array_key_exists('relations', $data)) {
            $this->syncRelations($exercise, $data['relations'] ?? []);
            $changed = true;
        }
        if ($changed) {
            $this->cache->bump($exercise->gym_id);
        }
    }

    /** Replace all typed relations of an exercise. Self-relations are rejected. */
    public function syncRelations(Exercise $exercise, array $relations): void
    {
        ExerciseRelation::where('exercise_id', $exercise->id)->delete();
        foreach (array_values($relations) as $i => $relation) {
            if ((int) $relation['related_exercise_id'] === $exercise->id) {
                throw ValidationException::withMessages(["relations.{$i}.related_exercise_id" => ['An exercise cannot be related to itself.']]);
            }
            $row = new ExerciseRelation([
                'exercise_id' => $exercise->id,
                'related_exercise_id' => (int) $relation['related_exercise_id'],
                'type' => $relation['type'],
                'reason' => $relation['reason'] ?? null,
                'sort_order' => $relation['sort_order'] ?? $i,
            ]);
            $this->support->applyTranslations($row, ['notes' => $relation['notes'] ?? null], ['notes']);
            $row->save();
        }
    }

    /**
     * Copy an exercise (typically a platform one) into the current gym as an editable, gym-owned row.
     * Muscles, equipment, categories, relations and media references are copied; usage stats are not.
     */
    public function duplicate(Exercise $source, User $user, ?int $gymId): Exercise
    {
        if ($gymId === null) {
            throw ValidationException::withMessages(['gym' => ['Select a gym (X-Gym-Id) to duplicate an exercise into.']]);
        }
        $source->loadMissing(['muscles', 'equipment', 'categories', 'media']);
        $sourceRelations = ExerciseRelation::where('exercise_id', $source->id)->get();

        return DB::transaction(function () use ($source, $sourceRelations, $user, $gymId) {
            $copy = $source->replicate(['usage_count', 'created_by', 'gym_id', 'slug', 'deleted_at']);
            $copy->gym_id = $gymId;
            $copy->created_by = $user->id;
            $copy->usage_count = 0;
            $copy->slug = $this->support->uniqueSlug(Exercise::class, $source->slug, $gymId);
            if ($source->gym_id === $gymId) {
                // Copy within the same gym: mark the name so the two rows are distinguishable.
                foreach ($source->getTranslations('name') as $locale => $name) {
                    $copy->setTranslation('name', $locale, $name.($locale === 'ar' ? ' (نسخة)' : ' (copy)'));
                }
            }
            if ($copy->status === 'archived') {
                $copy->status = 'draft';
            }
            $copy->save();

            $copy->muscles()->sync($source->muscles->mapWithKeys(fn ($m) => [$m->id => ['role' => $m->pivot->role, 'activation' => $m->pivot->activation]])->all());
            $copy->equipment()->sync($source->equipment->mapWithKeys(fn ($e) => [$e->id => ['is_optional' => (bool) $e->pivot->is_optional]])->all());
            $copy->categories()->sync($source->categories->pluck('id')->all());
            foreach ($sourceRelations as $relation) {
                ExerciseRelation::create([
                    'exercise_id' => $copy->id,
                    'related_exercise_id' => $relation->related_exercise_id,
                    'type' => $relation->type,
                    'reason' => $relation->reason,
                    'notes' => $relation->getTranslations('notes') ?: null,
                    'sort_order' => $relation->sort_order,
                ]);
            }
            foreach ($source->media as $media) {
                $clone = $media->replicate();
                $clone->exercise_id = $copy->id;
                $clone->save();
            }
            $this->cache->bump($gymId);

            return $copy;
        });
    }

    public function setStatus(Exercise $exercise, string $status): Exercise
    {
        $exercise->status = $status;
        $exercise->save();

        return $exercise;
    }

    // ---- Media ----

    public function addMedia(Exercise $exercise, array $data, ?UploadedFile $file): ExerciseMedia
    {
        return DB::transaction(function () use ($exercise, $data, $file) {
            $item = new ExerciseMedia(['exercise_id' => $exercise->id]);
            $item->sort_order = $data['sort_order'] ?? ((int) ExerciseMedia::where('exercise_id', $exercise->id)->max('sort_order') + 1);
            $this->fillMedia($item, $exercise, $data, $file);
            $item->save();
            $this->ensureSinglePrimary($item);

            return $item->load('media');
        });
    }

    public function updateMedia(ExerciseMedia $item, Exercise $exercise, array $data, ?UploadedFile $file): ExerciseMedia
    {
        return DB::transaction(function () use ($item, $exercise, $data, $file) {
            if (array_key_exists('sort_order', $data)) {
                $item->sort_order = (int) $data['sort_order'];
            }
            $previousMediaId = $item->media_id;
            $this->fillMedia($item, $exercise, $data, $file);
            $item->save();
            if ($previousMediaId && $previousMediaId !== $item->media_id) {
                $this->releaseUpload($previousMediaId);
            }
            $this->ensureSinglePrimary($item);

            return $item->load('media');
        });
    }

    public function deleteMedia(ExerciseMedia $item): void
    {
        $mediaId = $item->media_id;
        $item->delete();
        if ($mediaId) {
            $this->releaseUpload($mediaId);
        }
    }

    public function reorderMedia(Exercise $exercise, array $ids): void
    {
        foreach (array_values($ids) as $i => $id) {
            ExerciseMedia::where('exercise_id', $exercise->id)->whereKey($id)->update(['sort_order' => $i]);
        }
        $this->cache->bump($exercise->gym_id);
    }

    private function fill(Exercise $exercise, array $data): void
    {
        foreach (self::SCALARS as $field) {
            if (array_key_exists($field, $data)) {
                $exercise->{$field} = $field === 'allow_substitution' ? (bool) $data[$field] : $data[$field];
            }
        }
        $this->support->applyTranslations($exercise, $data, self::TRANSLATABLE_INPUT);
    }

    private function fillMedia(ExerciseMedia $item, Exercise $exercise, array $data, ?UploadedFile $file): void
    {
        foreach (['type', 'language', 'duration_seconds', 'status'] as $field) {
            if (array_key_exists($field, $data)) {
                $item->{$field} = $data[$field];
            }
        }
        if (array_key_exists('is_primary', $data)) {
            $item->is_primary = (bool) $data['is_primary'];
        }
        $this->support->applyTranslations($item, $data, ['caption']);

        if ($file) {
            $media = $this->media->store($file, 'exercise-media', $exercise, false, $exercise->gym_id);
            $item->media_id = $media->id;
            $item->external_url = null;
            $item->provider = 'upload';
            if (! $item->duration_seconds && $media->duration_seconds) {
                $item->duration_seconds = $media->duration_seconds;
            }
        } elseif (! empty($data['external_url'])) {
            $item->external_url = $data['external_url'];
            $item->provider = VideoUrl::provider($data['external_url']);
            if ($item->media_id) {
                $this->releaseUpload($item->media_id);
            }
            $item->media_id = null;
        }
    }

    private function ensureSinglePrimary(ExerciseMedia $item): void
    {
        if ($item->is_primary) {
            ExerciseMedia::where('exercise_id', $item->exercise_id)->whereKeyNot($item->id)->where('is_primary', true)->update(['is_primary' => false]);
        }
    }

    /** Delete an uploaded file once no exercise media row (originals or duplicates) references it any more. */
    private function releaseUpload(int $mediaId): void
    {
        if (ExerciseMedia::where('media_id', $mediaId)->exists()) {
            return;
        }
        $media = \App\Models\Media::find($mediaId);
        if ($media) {
            $this->media->delete($media);
        }
    }
}
