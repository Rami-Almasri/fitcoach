<?php

use App\Http\Middleware\EnsureFeatureEnabled;
use App\Http\Middleware\SetLocale;
use App\Http\Middleware\SetTenant;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Exceptions\UnauthorizedException as PermissionUnauthorized;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'tenant' => SetTenant::class,
            'locale' => SetLocale::class,
            'feature' => EnsureFeatureEnabled::class,
            'permission' => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role' => \Spatie\Permission\Middleware\RoleMiddleware::class,
        ]);
        $middleware->api(prepend: [SetLocale::class]);
        // Resolve the tenant before implicit route-model binding so {model} lookups are gym-scoped
        // (auth already precedes SubstituteBindings in the default priority list).
        $middleware->prependToPriorityList(
            before: \Illuminate\Routing\Middleware\SubstituteBindings::class,
            prepend: SetTenant::class,
        );
        $middleware->trustProxies(at: '*');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $request->is('api/*') || $request->expectsJson());

        $json = fn (string $message, int $status, array $errors = []) => response()->json([
            'success' => false,
            'message' => $message,
            'errors' => (object) $errors,
        ], $status);

        $exceptions->render(function (ValidationException $e, Request $request) use ($json) {
            if ($request->is('api/*')) {
                return $json($e->getMessage() ?: __('api.validation_failed'), 422, $e->errors());
            }
        });
        $exceptions->render(function (AuthenticationException $e, Request $request) use ($json) {
            if ($request->is('api/*')) {
                return $json(__('api.unauthenticated'), 401);
            }
        });
        $exceptions->render(function (AuthorizationException|AccessDeniedHttpException|PermissionUnauthorized $e, Request $request) use ($json) {
            if ($request->is('api/*')) {
                return $json(__('api.forbidden'), 403);
            }
        });
        $exceptions->render(function (ModelNotFoundException|NotFoundHttpException $e, Request $request) use ($json) {
            if ($request->is('api/*')) {
                return $json(__('api.not_found'), 404);
            }
        });
        $exceptions->render(function (ThrottleRequestsException $e, Request $request) use ($json) {
            if ($request->is('api/*')) {
                return $json(__('api.too_many_requests'), 429);
            }
        });
        $exceptions->render(function (HttpExceptionInterface $e, Request $request) use ($json) {
            if ($request->is('api/*')) {
                return $json($e->getMessage() ?: __('api.error'), $e->getStatusCode());
            }
        });
        $exceptions->render(function (\Throwable $e, Request $request) use ($json) {
            if ($request->is('api/*') && ! config('app.debug')) {
                return $json(__('api.server_error'), 500);
            }
        });
    })->create();
