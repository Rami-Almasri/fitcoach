<?php

namespace App\Http\Controllers\Api\V1\Coach;

use App\Http\Controllers\Api\V1\Admin\PlayerController as AdminPlayerController;

/**
 * Coach-portal players: same resource as the admin portal, restricted to the coach's
 * assigned players (unless `players.view_all`); new players are auto-assigned to the coach.
 */
class PlayerController extends AdminPlayerController
{
    protected function portal(): string
    {
        return 'coach';
    }
}
