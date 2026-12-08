<?php

namespace App\Http\Controllers\Api\V1\Admin\Library;

use App\Http\Requests\Library\MuscleGroupRequest;
use App\Http\Resources\Library\MuscleGroupResource;
use App\Models\MuscleGroup;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

/** Admin → muscle groups (permission muscles.manage). Hierarchical via parent_id. */
class MuscleGroupController extends LibraryAdminController
{
    protected function modelClass(Request $request): string
    {
        return MuscleGroup::class;
    }

    protected function resourceClass(): string
    {
        return MuscleGroupResource::class;
    }

    protected function requestClass(): string
    {
        return MuscleGroupRequest::class;
    }

    protected function imageFolder(): ?string
    {
        return 'muscles';
    }

    protected function imageColumn(): ?string
    {
        return 'anatomy_image_path';
    }

    protected function scalarFields(): array
    {
        return ['parent_id', 'region', 'body_side', 'color', 'model_identifier', 'recovery_hours', 'is_active', 'sort_order'];
    }

    protected function with(): array
    {
        return ['parent', 'bodyRegions'];
    }

    protected function filters(): array
    {
        return [
            'is_active' => 'bool',
            'region' => 'exact',
            'body_side' => 'exact',
            'parent_id' => fn ($q, $value) => $value === 'null' || $value === 'root' ? $q->whereNull('parent_id') : $q->where('parent_id', (int) $value),
        ];
    }

    protected function afterSave(Model $model, array $data): void
    {
        if (array_key_exists('body_region_ids', $data)) {
            $model->bodyRegions()->sync(array_map('intval', $data['body_region_ids'] ?? []));
            $this->cache->bump($model->gym_id);
        }
    }
}
