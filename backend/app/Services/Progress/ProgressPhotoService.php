<?php

namespace App\Services\Progress;

use App\Models\Player;
use App\Models\ProgressPhoto;
use App\Models\User;
use App\Services\Media\MediaService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class ProgressPhotoService
{
    public function __construct(private MediaService $media, private MeasurementService $measurements)
    {
    }

    public function upload(Player $player, UploadedFile $file, array $data, User $actor): ProgressPhoto
    {
        $media = $this->media->store($file, 'progress-photos', null, true, $player->gym_id);

        try {
            return DB::transaction(function () use ($player, $data, $actor, $media) {
                $photo = ProgressPhoto::create([
                    'gym_id' => $player->gym_id,
                    'player_id' => $player->id,
                    'media_id' => $media->id,
                    'pose' => $data['pose'] ?? 'front',
                    'custom_label' => $data['custom_label'] ?? null,
                    'taken_on' => $data['taken_on'] ?? GymClock::today()->toDateString(),
                    'weight_kg' => $data['weight_kg'] ?? null,
                    'notes' => $data['notes'] ?? null,
                    'visibility' => $data['visibility'] ?? settings()->get('privacy.progress_photo_default_visibility', 'coach'),
                    'uploaded_by' => $actor->id,
                ]);
                $media->forceFill(['model_type' => $photo->getMorphClass(), 'model_id' => $photo->id])->save();

                return $photo->setRelation('media', $media);
            });
        } catch (\Throwable $e) {
            $this->media->delete($media);
            throw $e;
        }
    }

    public function delete(ProgressPhoto $photo): void
    {
        $photo->loadMissing('media');
        DB::transaction(fn () => $photo->delete());
        if ($photo->media) {
            $this->media->delete($photo->media); // removes original + thumbnail files
        }
    }

    /** Can a staff user (coach/admin) see this photo? Player must be accessible, photo shared and permission granted. */
    public function visibleToStaff(User $user, ProgressPhoto $photo, Player $player): bool
    {
        return $photo->visibility !== 'private' && $user->can('photos.view') && PlayerAccess::canAccess($user, $player);
    }

    public function staffQuery(Player $player): Builder
    {
        return ProgressPhoto::query()->where('player_id', $player->id)->where('visibility', '!=', 'private');
    }

    /**
     * Before/after comparison. Either explicit ids or pose + date range (earliest in range vs latest in range).
     *
     * @return array{before: ?ProgressPhoto, after: ?ProgressPhoto}
     */
    public function pickComparison(Builder $base, array $params): array
    {
        if (! empty($params['before_id']) && ! empty($params['after_id'])) {
            $photos = (clone $base)->with('media')->whereKey([$params['before_id'], $params['after_id']])->get()->keyBy('id');
            abort_if($photos->count() !== ($params['before_id'] == $params['after_id'] ? 1 : 2), 404);

            return ['before' => $photos[$params['before_id']], 'after' => $photos[$params['after_id']]];
        }

        $q = (clone $base)->with('media')->where('pose', $params['pose'] ?? 'front')
            ->when($params['from'] ?? null, fn ($q, $v) => $q->whereDate('taken_on', '>=', $v))
            ->when($params['to'] ?? null, fn ($q, $v) => $q->whereDate('taken_on', '<=', $v));
        $before = (clone $q)->orderBy('taken_on')->orderBy('id')->first();
        $after = (clone $q)->orderByDesc('taken_on')->orderByDesc('id')->first();
        if ($before && $after && $before->id === $after->id) {
            $after = null;
        }

        return ['before' => $before, 'after' => $after];
    }

    public function comparisonPayload(Player $player, ?ProgressPhoto $before, ?ProgressPhoto $after, callable $present): array
    {
        $w = fn (?ProgressPhoto $p) => $p ? ($p->weight_kg ?? $this->measurements->weightOn($player, $p->taken_on->toDateString())) : null;
        [$wb, $wa] = [$w($before), $w($after)];

        return [
            'before' => $before ? $present($before) + ['effective_weight_kg' => $wb] : null,
            'after' => $after ? $present($after) + ['effective_weight_kg' => $wa] : null,
            'before_date' => $before?->taken_on->toDateString(),
            'after_date' => $after?->taken_on->toDateString(),
            'days_between' => $before && $after ? (int) $before->taken_on->diffInDays($after->taken_on) : null,
            'weight_delta_kg' => $wb !== null && $wa !== null ? round($wa - $wb, 1) : null,
        ];
    }
}
