<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\CustomFieldRequest;
use App\Http\Requests\Admin\ReorderRequest;
use App\Http\Resources\Admin\CustomFieldResource;
use App\Models\CustomField;
use App\Models\CustomFieldValue;
use App\Services\Admin\CustomFieldService;
use App\Support\Admin\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Custom field definitions (shared library: platform rows + gym rows). */
class CustomFieldController extends AdminController
{
    public function index(Request $request): JsonResponse
    {
        $list = ListQuery::for(CustomField::query(), $request)
            ->search(['key', 'label'])
            ->filters(['entity_type' => 'exact', 'type' => 'exact', 'is_active' => 'bool', 'is_required' => 'bool', 'visible_to_player' => 'bool'])
            ->sorts(['sort_order', 'key', 'created_at'], default: 'sort_order');

        return $this->paginated($list->paginate(), CustomFieldResource::class);
    }

    /** Active definitions for a form (`GET custom-fields/definitions/{entity}`). */
    public function definitions(string $entity, CustomFieldService $service): JsonResponse
    {
        abort_unless(in_array($entity, CustomField::ENTITIES, true), 404);

        return $this->success($service->definitionsFor($entity));
    }

    public function store(CustomFieldRequest $request): JsonResponse
    {
        $data = $request->validated();
        $field = new CustomField;
        $field->gym_id = $this->gymId();
        $this->fill($field, $data);
        $field->sort_order ??= (int) CustomField::query()->where('entity_type', $field->entity_type)->max('sort_order') + 1;
        $field->save();
        audit('custom_field.created', $field, [], [], $field->only(['entity_type', 'key', 'type', 'is_required']));

        return $this->created(new CustomFieldResource($field));
    }

    public function show(CustomField $customField): JsonResponse
    {
        return $this->success(new CustomFieldResource($customField));
    }

    public function update(CustomFieldRequest $request, CustomField $customField): JsonResponse
    {
        $this->ensureEditable($customField);
        $old = $customField->only(['entity_type', 'key', 'type', 'is_required', 'is_active', 'visible_to_player']);
        $this->fill($customField, $request->validated());
        $customField->save();
        $changes = array_intersect_key($customField->getChanges(), $old);
        if ($changes) {
            audit('custom_field.updated', $customField, [], array_intersect_key($old, $changes), $changes);
        }

        return $this->success(new CustomFieldResource($customField), __('api.updated'));
    }

    public function destroy(CustomField $customField): JsonResponse
    {
        $this->ensureEditable($customField);
        DB::transaction(function () use ($customField) {
            audit('custom_field.deleted', $customField, ['key' => $customField->key, 'entity_type' => $customField->entity_type]);
            CustomFieldValue::where('custom_field_id', $customField->id)->delete();
            $customField->delete();
        });

        return $this->noContent();
    }

    public function reorder(ReorderRequest $request): JsonResponse
    {
        $ids = $request->validated('ids');
        $fields = CustomField::query()->whereKey($ids)->get()->keyBy('id');
        abort_if($fields->count() !== count($ids), 404);
        $fields->each(fn ($f) => $this->ensureEditable($f));

        DB::transaction(function () use ($ids, $fields) {
            foreach ($ids as $position => $id) {
                $fields[$id]->forceFill(['sort_order' => $position + 1])->save();
            }
        });

        return $this->success(['ids' => $ids], __('admin.reordered'));
    }

    private function fill(CustomField $field, array $data): void
    {
        $field->fill(array_intersect_key($data, array_flip(['entity_type', 'key', 'type', 'is_required', 'is_active', 'visible_to_player', 'sort_order'])));
        if (array_key_exists('options', $data)) {
            $field->options = in_array($field->type, ['select', 'multiselect'], true)
                ? CustomFieldService::normalizeOptions($data['options'])
                : null;
        } elseif (! in_array($field->type, ['select', 'multiselect'], true)) {
            $field->options = null;
        }
        foreach (['label', 'help_text'] as $attr) {
            if (array_key_exists($attr, $data)) {
                Translatable::fill($field, $attr, $data[$attr]);
            }
        }
    }

    private function ensureEditable(CustomField $field): void
    {
        abort_unless($field->isEditableBy(auth()->user()), 403, __('admin.not_editable'));
    }
}
