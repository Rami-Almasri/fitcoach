<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Resources\Admin\AuditLogResource;
use App\Models\AuditLog;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Audit trail. Gym admins see only their gym; super admins (platform view) see all. */
class AuditLogController extends AdminController
{
    public function index(Request $request): JsonResponse
    {
        $gymId = $this->gymId();
        $query = AuditLog::query()
            ->with('user:id,name,first_name,last_name,email,avatar_path')
            ->when($gymId, fn ($q) => $q->where('audit_logs.gym_id', $gymId));

        $list = ListQuery::for($query, $request)
            ->search(['action', 'auditable_type', 'ip_address', 'user.name', 'user.email'])
            ->filters([
                'action' => function ($q, $value) {
                    is_string($value) && str_ends_with($value, '.*')
                        ? $q->where('audit_logs.action', 'like', addcslashes(substr($value, 0, -1), '%_\\').'%')
                        : $q->whereIn('audit_logs.action', is_array($value) ? $value : explode(',', (string) $value));
                },
                'user_id' => 'exact',
                'auditable_type' => 'exact',
                'auditable_id' => 'exact',
                'gym_id' => fn ($q, $v) => $gymId ? null : $q->where('audit_logs.gym_id', $v),
                'created_at' => 'date_range',
            ])
            ->sorts(['created_at', 'action'], default: '-created_at');

        return $this->paginated($list->paginate(), AuditLogResource::class);
    }

    public function show(int $id): JsonResponse
    {
        $log = AuditLog::query()->with('user:id,name,first_name,last_name,email,avatar_path')
            ->when($this->gymId(), fn ($q, $gymId) => $q->where('gym_id', $gymId))
            ->findOrFail($id);

        return $this->success(new AuditLogResource($log));
    }
}
