<?php

namespace App\Http\Middleware\Progress;

use Closure;
use Illuminate\Contracts\Routing\Registrar;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Symfony\Component\HttpFoundation\Response;

/**
 * Route-model binding executed AFTER `tenant`, so tenant global scopes apply while resolving
 * {player}, {checkIn}, ... (other gym → 404). The framework SubstituteBindings is sorted before custom
 * middleware by the priority list, so progress routes exclude it and list this one after `tenant`.
 * Composition, not inheritance (excluding a middleware also excludes its subclasses).
 */
class SubstituteBindingsAfterTenant
{
    public function __construct(private Registrar $router)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        return (new SubstituteBindings($this->router))->handle($request, $next);
    }
}
