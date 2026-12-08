<?php

namespace App\Http\Controllers\Api\V1\Coach\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\CoachPublicProfileRequest;
use App\Http\Resources\Cms\PublicCoachResource;
use App\Models\Coach;
use App\Services\Marketplace\MarketplaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coach revenue (marketplace) and public-profile options. */
class CoachMarketplaceController extends ApiController
{
    /** GET /coach/revenue?from=&to= */
    public function revenue(Request $request, MarketplaceService $marketplace): JsonResponse
    {
        $request->validate(['from' => ['nullable', 'date'], 'to' => ['nullable', 'date', 'after_or_equal:from']]);
        $coach = Coach::query()->findOrFail(MarketplaceListingController::coachId($request));

        return $this->success($marketplace->revenue($coach, $request->query('from'), $request->query('to')));
    }

    /** GET /coach/public-profile */
    public function showProfile(Request $request): JsonResponse
    {
        $coach = Coach::query()->with('user')->findOrFail(MarketplaceListingController::coachId($request));

        return $this->success($this->profile($coach));
    }

    /** PUT /coach/public-profile {show_contact, headline} */
    public function updateProfile(CoachPublicProfileRequest $request): JsonResponse
    {
        $coach = Coach::query()->with('user')->findOrFail(MarketplaceListingController::coachId($request));
        $attrs = [];
        if ($request->has('show_contact')) {
            $attrs['show_contact'] = $request->boolean('show_contact');
        }
        if ($request->has('headline')) {
            $attrs['headline'] = json_encode($request->translatable('headline'), JSON_UNESCAPED_UNICODE);
        }
        $coach->forceFill($attrs)->save();

        return $this->success($this->profile($coach->fresh('user')), __('api.updated'));
    }

    private function profile(Coach $coach): array
    {
        $raw = $coach->getAttributes()['headline'] ?? null;

        return [
            'is_public' => (bool) $coach->is_public,
            'show_contact' => PublicCoachResource::showsContact($coach),
            'headline' => PublicCoachResource::headline($coach),
            'translations' => ['headline' => is_string($raw) ? json_decode($raw, true) : $raw],
            'slug' => $coach->slug,
        ];
    }
}
