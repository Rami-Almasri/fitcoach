<?php

namespace App\Http\Controllers\Api\V1\Admin\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\ContactStatusRequest;
use App\Http\Resources\Cms\ContactMessageResource;
use App\Models\ContactMessage;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin → Website → Inbox. */
class ContactMessageController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(ContactMessage::query(), $request)
            ->search(['name', 'email', 'subject', 'message'])
            ->filters(['status' => 'exact', 'created_at' => 'date_range'])
            ->sorts(['created_at', 'status'], default: '-created_at');

        return $this->paginated($q->paginate(), ContactMessageResource::class, [
            'unread' => ContactMessage::where('status', 'new')->count(),
        ]);
    }

    /** Opening a message marks it as read. */
    public function show(ContactMessage $message): JsonResponse
    {
        if ($message->status === 'new') {
            $message->update(['status' => 'read', 'read_at' => now()]);
        }

        return $this->success(new ContactMessageResource($message));
    }

    public function update(ContactStatusRequest $request, ContactMessage $message): JsonResponse
    {
        $status = $request->validated('status');
        $message->update([
            'status' => $status,
            'read_at' => $status === 'new' ? null : ($message->read_at ?? now()),
        ]);

        return $this->success(new ContactMessageResource($message), __('api.updated'));
    }

    public function destroy(ContactMessage $message): JsonResponse
    {
        $message->delete();

        return $this->noContent();
    }
}
