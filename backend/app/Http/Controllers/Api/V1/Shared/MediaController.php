<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Models\Media;
use App\Services\Media\MediaService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MediaController extends ApiController
{
    public function __construct(private MediaService $media)
    {
    }

    /** Media library (admin). */
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->can('media.manage'), 403);

        $query = Media::query()->with('uploader:id,name')
            ->when(! tenant()->isBypassed(), fn ($q) => $q->where(fn ($q) => $q->where('gym_id', tenant()->id())->orWhereNull('gym_id')))
            ->where('is_private', false);

        $list = ListQuery::for($query, $request)
            ->search(['original_name', 'collection'])
            ->filters(['kind' => 'exact', 'collection' => 'exact'])
            ->sorts(['created_at', 'size', 'original_name']);

        $page = $list->paginate();
        $page->setCollection($page->getCollection()->map->toApiArray());

        return $this->paginated($page);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'file' => MediaService::rules(['image', 'video', 'document'], true),
            'collection' => ['required', 'string', 'alpha_dash', 'max:64'],
            'is_private' => ['sometimes', 'boolean'],
        ]);
        abort_unless($request->user()->can('media.manage') || $request->boolean('is_private'), 403);

        $media = $this->media->store($request->file('file'), $request->input('collection'), null, $request->boolean('is_private'));

        return $this->created($media->toApiArray());
    }

    public function destroy(Request $request, Media $media): JsonResponse
    {
        $own = $media->uploaded_by === $request->user()->id;
        $sameGym = $media->gym_id !== null && $media->gym_id === tenant()->id();
        abort_unless($request->user()->is_super_admin || ($sameGym && ($own || $request->user()->can('media.manage'))), 404);

        $this->media->delete($media);

        return $this->noContent();
    }

    /** Serves a private file; reachable only through a temporary signed URL. */
    public function private(Request $request, string $uuid): StreamedResponse
    {
        $media = Media::where('uuid', $uuid)->where('is_private', true)->firstOrFail();
        $path = $request->boolean('thumb') && $media->thumbnail_path ? $media->thumbnail_path : $media->path;
        abort_unless(Storage::disk($media->disk)->exists($path), 404);

        return Storage::disk($media->disk)->response($path, $media->original_name, [
            'Cache-Control' => 'private, max-age=600',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
