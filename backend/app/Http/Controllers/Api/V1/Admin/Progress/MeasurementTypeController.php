<?php

namespace App\Http\Controllers\Api\V1\Admin\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Progress\MeasurementTypeRequest;
use App\Http\Resources\Progress\MeasurementTypeResource;
use App\Models\MeasurementType;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Admin CRUD for the shared measurement type library (permission lookups.manage). */
class MeasurementTypeController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(MeasurementType::query(), $request)
            ->search(['slug', 'name'])
            ->filters(['unit_kind' => 'exact', 'is_active' => 'bool', 'gym_id' => 'null'])
            ->sorts(['sort_order', 'created_at', 'slug'], default: 'sort_order')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($q->paginate(), MeasurementTypeResource::class);
    }

    public function show(MeasurementType $measurementType): JsonResponse
    {
        return $this->success(new MeasurementTypeResource($measurementType));
    }

    public function store(MeasurementTypeRequest $request): JsonResponse
    {
        $data = $request->validated();
        $type = new MeasurementType($data);
        $type->gym_id = tenant()->id();
        $type->slug = $data['slug'] ?? $this->uniqueSlug($request->input('name'));
        $type->default_unit = $data['default_unit'] ?? MeasurementType::CANONICAL_UNITS[$data['unit_kind']] ?? null;
        $type->sort_order = $data['sort_order'] ?? ((int) MeasurementType::max('sort_order') + 1);
        $type->save();

        return $this->created(new MeasurementTypeResource($type));
    }

    public function update(MeasurementTypeRequest $request, MeasurementType $measurementType): JsonResponse
    {
        $this->ensureEditable($request, $measurementType);
        $measurementType->fill($request->validated())->save();

        return $this->success(new MeasurementTypeResource($measurementType), __('api.updated'));
    }

    public function destroy(Request $request, MeasurementType $measurementType): JsonResponse
    {
        $this->ensureEditable($request, $measurementType);
        $measurementType->delete();

        return $this->noContent();
    }

    public function restore(Request $request, int $id): JsonResponse
    {
        $type = MeasurementType::onlyTrashed()->findOrFail($id);
        $this->ensureEditable($request, $type);
        $type->restore();

        return $this->success(new MeasurementTypeResource($type), __('api.restored'));
    }

    /** Body: {ids: [3,1,2]} — only types editable by the user are reordered. */
    public function reorder(Request $request): JsonResponse
    {
        $data = $request->validate(['ids' => ['required', 'array', 'min:1', 'max:500'], 'ids.*' => ['integer', 'distinct']]);
        $types = MeasurementType::whereKey($data['ids'])->get()->keyBy('id');
        abort_if($types->count() !== count($data['ids']), 422, __('api.validation_failed'));

        DB::transaction(function () use ($data, $types, $request) {
            foreach ($data['ids'] as $i => $id) {
                $type = $types[$id];
                if ($type->isEditableBy($request->user())) {
                    $type->forceFill(['sort_order' => $i + 1])->save();
                }
            }
        });

        return $this->success(MeasurementTypeResource::collection(MeasurementType::orderBy('sort_order')->orderBy('id')->limit(500)->get())->resolve($request), __('api.saved'));
    }

    private function ensureEditable(Request $request, MeasurementType $type): void
    {
        abort_unless($type->isEditableBy($request->user()), 403, __('progress.library_locked'));
    }

    private function uniqueSlug(mixed $name): string
    {
        $base = Str::slug(is_array($name) ? ($name['en'] ?? reset($name)) : (string) $name) ?: 'measurement';
        $slug = $base;
        $i = 2;
        while (MeasurementType::withTrashed()->where('slug', $slug)->where('gym_id', tenant()->id())->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
