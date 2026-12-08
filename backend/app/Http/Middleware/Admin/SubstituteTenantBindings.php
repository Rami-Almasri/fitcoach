<?php

namespace App\Http\Middleware\Admin;

use Closure;
use Illuminate\Contracts\Routing\Registrar;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Symfony\Component\HttpFoundation\Response;

/**
 * Route-model binding that runs AFTER the `tenant` middleware, so tenant global scopes
 * apply while resolving {player}, {coach}, ... (a model from another gym resolves to 404).
 *
 * The framework's SubstituteBindings is sorted before custom middleware by the middleware
 * priority list; route groups using this class exclude it (`withoutMiddleware`) and list this
 * one after `tenant`. Composition (not inheritance) because excluded middleware also
 * excludes subclasses.
 */
class SubstituteTenantBindings
{
    public function __construct(private Registrar $router)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        return (new SubstituteBindings($this->router))->handle($request, $next);
    }
}
