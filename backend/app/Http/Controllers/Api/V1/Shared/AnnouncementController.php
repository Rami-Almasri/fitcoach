<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Communication\AnnouncementRequest;
use App\Http\Resources\Communication\AnnouncementResource;
use App\Models\Announcement;
use App\Services\Communication\AnnouncementService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Announcements (permission announcements.send). Delivery uses the `announcement` notification template. */
class AnnouncementController extends ApiController
{
    public function __construct(private AnnouncementService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $list = ListQuery::for(Announcement::query()->with(['author:id,name', 'role:id,name']), $request)
            ->search(['title', 'body'])
            ->filters(['status' => 'exact', 'audience' => 'exact', 'created_at' => 'date_range'])
            ->sorts(['created_at', 'scheduled_at', 'sent_at', 'title'])
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), AnnouncementResource::class);
    }

    public function store(AnnouncementRequest $request): JsonResponse
    {
        $data = $request->validated();
        $announcement = Announcement::create($this->payload($data) + [
            'author_id' => $request->user()->id,
            'status' => ! empty($data['scheduled_at']) ? Announcement::STATUS_SCHEDULED : Announcement::STATUS_DRAFT,
        ]);

        return $this->created($this->present($announcement));
    }

    public function show(int $announcementId): JsonResponse
    {
        $announcement = Announcement::query()->findOrFail($announcementId);
        return $this->success($this->present($announcement));
    }

    public function update(AnnouncementRequest $request, int $announcementId): JsonResponse
    {
        $announcement = Announcement::query()->findOrFail($announcementId);
        abort_unless($announcement->isEditable(), 422, 'Sent announcements cannot be edited.');
        $data = $request->validated();
        $announcement->fill($this->payload($data + $announcement->only(['audience'])));
        if (array_key_exists('scheduled_at', $data)) {
            $announcement->status = $data['scheduled_at'] ? Announcement::STATUS_SCHEDULED : Announcement::STATUS_DRAFT;
        }
        $announcement->save();

        return $this->success($this->present($announcement), __('api.updated'));
    }

    public function destroy(int $announcementId): JsonResponse
    {
        $announcement = Announcement::query()->findOrFail($announcementId);
        abort_if($announcement->status === Announcement::STATUS_SENDING, 422, 'The announcement is being sent.');
        $announcement->delete();

        return $this->noContent();
    }

    /** POST /announcements/{a}/send — queue delivery now. */
    public function send(int $announcementId): JsonResponse
    {
        $announcement = Announcement::query()->findOrFail($announcementId);
        abort_unless($this->service->sendNow($announcement), 422, 'This announcement was already sent.');

        return $this->success($this->present($announcement->refresh()), __('api.saved'), 202);
    }

    /** GET /announcements/{a}/recipients-count — audience size estimate. */
    public function recipientsCount(int $announcementId): JsonResponse
    {
        $announcement = Announcement::query()->findOrFail($announcementId);
        return $this->success(['count' => $this->service->recipientsCount($announcement)]);
    }

    private function payload(array $data): array
    {
        $out = array_intersect_key($data, array_flip(['title', 'body', 'audience', 'role_id', 'user_ids', 'scheduled_at']));
        if (isset($data['audience'])) {
            if ($data['audience'] !== 'role') {
                $out['role_id'] = null;
            }
            if ($data['audience'] !== 'custom') {
                $out['user_ids'] = null;
            }
        }

        return $out;
    }

    private function present(Announcement $announcement): array
    {
        return (new AnnouncementResource($announcement->loadMissing(['author:id,name', 'role:id,name'])))->resolve(request());
    }
}
