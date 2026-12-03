<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\GymPublicResource;
use App\Models\Gym;
use App\Models\Language;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public bootstrap: tenant branding, languages and enabled modules for the SPA shell. */
class BootstrapController extends ApiController
{
    public function __invoke(Request $request): JsonResponse
    {
        $slug = $request->query('gym');
        $gym = $slug
            ? Gym::where('slug', $slug)->whereIn('status', ['active', 'trial'])->first()
            : Gym::whereIn('status', ['active', 'trial'])->orderBy('id')->first();

        $languages = Language::where('is_active', true)->orderBy('sort_order')->get(['code', 'name', 'native_name', 'direction']);

        return $this->success([
            'gym' => $gym ? (new GymPublicResource($gym))->resolve($request) : null,
            'locales' => $languages->map(fn ($l) => ['code' => $l->code, 'name' => $l->native_name, 'dir' => $l->direction])->values(),
            'default_locale' => $gym ? settings()->get('localization.default_locale', $gym->locale, $gym->id) : config('app.locale'),
            'features' => features()->all($gym?->id),
            'registration_enabled' => $gym ? (bool) settings()->get('general.registration_enabled', true, $gym->id) : false,
            'app_name' => $gym?->resolvedBranding()['app_name'] ?? settings()->get('general.app_name', null, null),
        ]);
    }
}
