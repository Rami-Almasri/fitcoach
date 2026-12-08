<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Cms\PublicCoachResource;
use App\Http\Resources\Cms\PublicListingResource;
use App\Models\Coach;
use App\Models\MarketplaceListing;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Public coach directory: only is_public + active coaches with active user accounts. */
class CoachProfileController extends ApiController
{
    private function query(): Builder
    {
        return Coach::query()->with('user')
            ->where('is_public', true)
            ->where('status', 'active')
            ->whereHas('user', fn ($q) => $q->where('status', 'active'));
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for($this->query(), $request)
            ->search(['specialization', 'bio', 'user.first_name', 'user.last_name'])
            ->filters(['accepts_new_clients' => 'bool'])
            ->sorts(['years_experience', 'created_at', 'id'], default: 'id');

        return $this->paginated($q->paginate(), PublicCoachResource::class);
    }

    public function show(string $slug): JsonResponse
    {
        $coach = $this->query()->where('slug', $slug)->firstOrFail();

        $programs = features()->enabled('marketplace')
            ? MarketplaceListing::query()->published()->where('coach_id', $coach->id)->with(['cover', 'coach.user'])
                ->orderByDesc('published_at')->limit(12)->get()
                ->map(fn ($l) => (new PublicListingResource($l))->resolve(request()))->all()
            : [];

        return $this->success((new PublicCoachResource($coach))->detailed($programs));
    }
}
