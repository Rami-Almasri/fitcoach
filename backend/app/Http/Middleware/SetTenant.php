<?php

namespace App\Http\Middleware;

use App\Models\Gym;
use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Resolves the tenant for authenticated requests.
 * - Regular users: always their own gym (cannot be overridden).
 * - Super admins: gym from `X-Gym-Id` header if present, otherwise platform mode (scopes bypassed).
 * Blocks users of suspended/cancelled gyms and suspended users.
 */
class SetTenant
{
    public function __construct(private TenantContext $tenant)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user) {
            return $next($request);
        }

        if (! $user->isActive()) {
            return response()->json(['success' => false, 'message' => __('auth.account_suspended'), 'errors' => (object) []], 403);
        }

        if ($user->is_super_admin) {
            $header = $request->header('X-Gym-Id');
            if ($header && ctype_digit((string) $header) && Gym::whereKey((int) $header)->exists()) {
                $this->tenant->set((int) $header);
            } else {
                $this->tenant->set(null);
                $this->tenant->bypass();
            }

            return $next($request);
        }

        $gym = $user->gym;
        if (! $gym) {
            return response()->json(['success' => false, 'message' => __('auth.no_gym'), 'errors' => (object) []], 403);
        }
        if (! $gym->isOperational()) {
            return response()->json(['success' => false, 'message' => __('auth.gym_suspended'), 'errors' => (object) []], 403);
        }

        $this->tenant->set($gym->id);
        $user->unsetRelation('roles')->unsetRelation('permissions');

        return $next($request);
    }
}
