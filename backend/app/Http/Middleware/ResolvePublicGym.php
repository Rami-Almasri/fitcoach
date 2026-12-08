<?php

namespace App\Http\Middleware;

use App\Models\Gym;
use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Public (unauthenticated) library routes: the tenant comes from ?gym={slug} (or X-Gym-Slug header).
 * Without a gym only platform content is visible. Unknown or non-operational gyms → 404.
 * Never bypasses tenant scopes and marks the request as public so resources strip internal fields.
 */
class ResolvePublicGym
{
    public function __construct(private TenantContext $tenant)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $slug = $request->query('gym') ?? $request->header('X-Gym-Slug');
        $gymId = null;

        if (is_string($slug) && $slug !== '') {
            $gym = preg_match('/^[a-z0-9-]{1,120}$/', $slug) ? Gym::where('slug', $slug)->first() : null;
            if (! $gym || ! $gym->isOperational()) {
                return response()->json(['success' => false, 'message' => __('api.not_found'), 'errors' => (object) []], 404);
            }
            $gymId = $gym->id;
        }

        $this->tenant->set($gymId); // set() also clears any bypass flag
        $request->attributes->set('library.public', true);

        return $next($request);
    }
}
