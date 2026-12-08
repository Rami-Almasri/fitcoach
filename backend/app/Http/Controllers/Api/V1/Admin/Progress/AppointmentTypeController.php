<?php

namespace App\Http\Controllers\Api\V1\Admin\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Models\AppointmentType;
use App\Rules\Progress\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/** Admin CRUD for the shared appointment type library (lookups.manage). */
class AppointmentTypeController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(AppointmentType::query(), $request)
            ->search(['slug', 'name'])
            ->filters(['is_active' => 'bool'])
            ->sorts(['sort_order', 'created_at'], default: 'sort_order')
            ->withTrashed($request->boolean('trashed'));
        $page = $q->paginate();
        $page->setCollection($page->getCollection()->map(fn ($t) => self::present($t, $request, true)));

        return $this->paginated($page);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(true));
        $type = new AppointmentType($data);
        $type->gym_id = tenant()->id();
        $base = Str::slug(is_array($data['name']) ? ($data['name']['en'] ?? reset($data['name'])) : $data['name']) ?: 'appointment';
        $slug = $base;
        for ($i = 2; AppointmentType::withTrashed()->where('slug', $slug)->where('gym_id', tenant()->id())->exists(); $i++) {
            $slug = "{$base}-{$i}";
        }
        $type->slug = $slug;
        $type->save();

        return $this->created(self::present($type, $request, true));
    }

    public function show(Request $request, AppointmentType $appointmentType): JsonResponse
    {
        return $this->success(self::present($appointmentType, $request, true));
    }

    public function update(Request $request, AppointmentType $appointmentType): JsonResponse
    {
        abort_unless($appointmentType->isEditableBy($request->user()), 403, __('progress.library_locked'));
        $appointmentType->fill($request->validate($this->rules(false)))->save();

        return $this->success(self::present($appointmentType, $request, true), __('api.updated'));
    }

    public function destroy(Request $request, AppointmentType $appointmentType): JsonResponse
    {
        abort_unless($appointmentType->isEditableBy($request->user()), 403, __('progress.library_locked'));
        $appointmentType->delete();

        return $this->noContent();
    }

    public static function present(AppointmentType $t, Request $request, bool $translations = false): array
    {
        return [
            'id' => $t->id, 'slug' => $t->slug, 'name' => $t->name, 'duration_minutes' => $t->duration_minutes,
            'color' => $t->color, 'is_active' => $t->is_active, 'sort_order' => $t->sort_order,
            'is_global' => $t->gym_id === null,
            'can_edit' => $request->user() ? $t->isEditableBy($request->user()) : false,
            'translations' => $translations ? ['name' => $t->getTranslations('name')] : null,
        ];
    }

    private function rules(bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes';

        return [
            'name' => [$req, Translatable::make(120)],
            'duration_minutes' => [$req, 'integer', 'between:5,720'],
            'color' => ['nullable', 'string', 'max:16'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
