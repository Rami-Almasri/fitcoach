<?php

namespace App\Http\Resources\Admin;

use App\Models\Role;
use App\Services\Admin\CoachStatsService;
use App\Services\Admin\CustomFieldService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** @mixin \App\Models\Coach */
class CoachDetailResource extends CoachResource
{
    public function toArray(Request $request): array
    {
        return array_merge(parent::toArray($request), [
            'bio' => $this->bio,
            'certifications' => $this->certifications ?? [],
            'social_links' => $this->social_links ?? (object) [],
            'availability' => $this->availability ?? (object) [],
            'roles' => $this->roles(),
            'custom_fields' => (object) app(CustomFieldService::class)->valuesFor($this->resource),
            'stats' => app(CoachStatsService::class)->for($this->resource),
            'translations' => [
                'bio' => (object) $this->getTranslations('bio'),
                'specialization' => (object) $this->getTranslations('specialization'),
            ],
        ]);
    }

    /** Roles of the coach's user inside the coach's gym (team-independent query). */
    private function roles(): array
    {
        $ids = DB::table(config('permission.table_names.model_has_roles'))
            ->where('model_type', 'user')
            ->where('model_id', $this->user_id)
            ->where(config('permission.column_names.team_foreign_key'), $this->gym_id)
            ->pluck('role_id');

        return Role::whereKey($ids)->orderBy('sort_order')->get(['id', 'name'])
            ->map(fn ($r) => ['id' => $r->id, 'name' => $r->name])->all();
    }
}
