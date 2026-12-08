<?php

namespace Tests\Feature\Core;

use App\Models\Player;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/** Implicit route-model binding must run after the tenant is resolved (and stay tenant-scoped). */
class TenantBindingTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Route::middleware(['api', 'auth:sanctum', 'tenant'])
            ->get('/api/v1/_test/players/{player}', fn (Player $player) => ['id' => $player->id]);
    }

    public function test_binding_resolves_inside_own_gym_and_404s_across_gyms(): void
    {
        $gymA = $this->makeGym();
        $gymB = $this->makeGym();
        $owner = $this->adminOf($gymA);
        $own = $this->playerOf($gymA)->player;
        $foreign = $this->playerOf($gymB)->player;

        $this->actingAsUser($owner)->getJson("/api/v1/_test/players/{$own->id}")->assertOk()->assertJsonPath('id', $own->id);
        $this->actingAsUser($owner)->getJson("/api/v1/_test/players/{$foreign->id}")->assertNotFound();
    }
}
