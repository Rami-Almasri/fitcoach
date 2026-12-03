<?php

namespace App\Http\Middleware;

use App\Models\Language;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

/** Applies the request locale from Accept-Language (restricted to active languages). */
class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $available = Cache::remember('languages:active', 3600, function () {
            try {
                return Language::where('is_active', true)->pluck('code')->all();
            } catch (\Throwable) {
                return [];
            }
        }) ?: [config('app.locale')];

        $requested = $request->header('Accept-Language');
        $locale = null;
        if ($requested) {
            foreach (explode(',', $requested) as $part) {
                $code = strtolower(substr(trim(explode(';', $part)[0]), 0, 2));
                if (in_array($code, $available, true)) {
                    $locale = $code;
                    break;
                }
            }
        }

        app()->setLocale($locale ?? $request->user()?->locale ?? config('app.locale'));

        return $next($request);
    }
}
