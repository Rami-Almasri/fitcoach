<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Resources\Admin\AuditLogResource;
use App\Models\AuditLog;
use App\Models\Player;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Player activity timeline from audit_logs: changes to the player record, its user account
 * and goals, plus any module entry tagged with meta.player_id. Values are scrubbed.
 * Coach notes are intentionally excluded (private staff content).
 */
class PlayerActivityController extends AdminController
{
    public function __invoke(Request $request, Player $player): JsonResponse
    {
        $this->authorize('view', $player);
        $goalIds = $player->goals()->pluck('id');

        $query = AuditLog::query()
            ->with('user:id,name,first_name,last_name,email,avatar_path')
            ->where('gym_id', $player->gym_id)
            ->where('action', 'not like', 'coachnote.%')
            ->where(function ($q) use ($player, $goalIds) {
                $q->where(fn ($q) => $q->where('auditable_type', 'player')->where('auditable_id', $player->id))
                    ->orWhere(fn ($q) => $q->where('auditable_type', 'user')->where('auditable_id', $player->user_id))
                    ->orWhere('meta->player_id', $player->id);
                if ($goalIds->isNotEmpty()) {
                    $q->orWhere(fn ($q) => $q->where('auditable_type', 'player_goal')->whereIn('auditable_id', $goalIds));
                }
            });

        $list = ListQuery::for($query, $request)
            ->filters(['action' => 'exact', 'created_at' => 'date_range'])
            ->sorts(['created_at'], default: '-created_at');

        return $this->paginated($list->paginate(), AuditLogResource::class);
    }
}
