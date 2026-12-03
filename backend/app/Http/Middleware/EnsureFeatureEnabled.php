<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Route middleware `feature:nutrition` — blocks disabled modules for the current gym. */
class EnsureFeatureEnabled
{
    public function handle(Request $request, Closure $next, string ...$keys): Response
    {
        // Platform mode (super admin without a selected gym) is not restricted by gym modules.
        if (tenant()->isBypassed()) {
            return $next($request);
        }

        foreach ($keys as $key) {
            if (! features()->enabled($key)) {
                return response()->json([
                    'success' => false,
                    'message' => __('api.feature_disabled'),
                    'errors' => (object) ['feature' => [$key]],
                ], 403);
            }
        }

        return $next($request);
    }
}
