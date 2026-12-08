<?php

namespace App\Http\Controllers\Api\V1\Player\Training\Concerns;

use App\Models\Player;
use Illuminate\Http\Request;

trait ResolvesSelfPlayer
{
    protected function me(Request $request): Player
    {
        return Player::with('user')->where('user_id', $request->user()->id)->firstOrFail();
    }
}
