<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Gym\UpdateGymFeaturesRequest;
use App\Http\Resources\Admin\FeatureResource;
use App\Models\Feature;
use App\Models\Gym;
use App\Models\GymFeature;
use App\Services\Features\FeatureService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/** Per-gym module toggles (super admin). */
class GymFeatureController extends AdminController
{
    public function __construct(private FeatureService $features)
    {
    }

    public function show(Gym $gym): JsonResponse
    {
        return $this->success($this->payload($gym));
    }

    public function update(UpdateGymFeaturesRequest $request, Gym $gym): JsonResponse
    {
        $values = $request->validated('features');
        $before = $this->features->all($gym->id);

        DB::transaction(function () use ($gym, $values) {
            $set = array_filter($values, fn ($v) => $v !== null);
            $this->features->setForGym($gym->id, $set);
            $reset = array_keys(array_filter($values, fn ($v) => $v === null));
            if ($reset) {
                GymFeature::where('gym_id', $gym->id)
                    ->whereIn('feature_id', Feature::whereIn('key', $reset)->select('id'))
                    ->delete();
                $this->features->flush();
            }
        });

        $after = $this->features->all($gym->id);
        $changed = array_keys(array_diff_assoc(array_map('intval', $after), array_map('intval', $before)));
        audit('gym.features_updated', $gym, [], array_intersect_key($before, array_flip($changed)), array_intersect_key($after, array_flip($changed)));

        return $this->success($this->payload($gym), __('api.updated'));
    }

    private function payload(Gym $gym): array
    {
        $overrides = GymFeature::where('gym_id', $gym->id)->pluck('enabled', 'feature_id');
        $resolved = $this->features->all($gym->id);

        return Feature::orderBy('sort_order')->orderBy('id')->get()->map(fn (Feature $f) => array_merge(
            (new FeatureResource($f))->resolve(request()),
            [
                'enabled' => (bool) ($resolved[$f->key] ?? false),
                'override' => $overrides->has($f->id) ? (bool) $overrides[$f->id] : null,
            ]
        ))->all();
    }
}
