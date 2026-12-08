<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Use AFTER ResolvePublicGym on public website routes that need a gym (pages, blog, coaches, marketplace, SEO):
 * ResolvePublicGym allows "no gym" (platform library mode); website content always requires ?gym= / X-Gym-Slug.
 */
class RequirePublicGym
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! tenant()->has()) {
            return response()->json(['success' => false, 'message' => __('api.not_found'), 'errors' => (object) []], 404);
        }

        return $next($request);
    }
}
