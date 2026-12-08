<?php

namespace App\Http\Controllers\Api\V1\Admin\Library;

use App\Http\Requests\Library\BodyRegionRequest;
use App\Http\Resources\Library\BodyRegionResource;
use App\Models\BodyRegion;
use App\Models\MuscleGroup;
use App\Rules\BelongsToTenant;
use App\Services\Exercises\LibrarySupport;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin → body regions (permission muscles.manage): clickable body-map shapes mapped to muscles. */
class BodyRegionController extends LibraryAdminController
{
    protected function modelClass(Request $request): string
    {
        return BodyRegion::class;
    }

    protected function resourceClass(): string
    {
        return BodyRegionResource::class;
    }

    protected function requestClass(): string
    {
        return BodyRegionRequest::class;
    }

    protected function imageFolder(): ?string
    {
        return null;
    }

    protected function translatable(): array
    {
        return ['name'];
    }

    protected function scalarFields(): array
    {
        return ['view', 'side', 'svg_id', 'model_identifier', 'is_active', 'sort_order'];
    }

    protected function with(): array
    {
        return ['muscles'];
    }

    protected function filters(): array
    {
        return ['is_active' => 'bool', 'view' => 'exact', 'side' => 'exact'];
    }

    protected function afterSave(Model $model, array $data): void
    {
        if (array_key_exists('muscle_ids', $data)) {
            $model->muscles()->sync(array_map('intval', $data['muscle_ids'] ?? []));
            $this->cache->bump($model->gym_id);
        }
    }

    /** PUT /admin/body-regions/{id}/muscles {muscle_ids: []} */
    public function syncMuscles(Request $request, string $id): JsonResponse
    {
        $region = $this->find($request, $id);
        $this->support->assertEditable($region, $request->user());
        $data = $request->validate([
            'muscle_ids' => ['present', 'array', 'max:50'],
            'muscle_ids.*' => ['integer', 'distinct', BelongsToTenant::for(MuscleGroup::class, LibrarySupport::visibleTo($region->gym_id))],
        ]);
        $this->afterSave($region, $data);

        return $this->respond($request, $region->load('muscles'));
    }
}
